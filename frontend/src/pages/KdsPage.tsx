import { useCallback, useEffect, useRef, useState } from "react";
import type { IMessage } from "@stomp/stompjs";
import { useAuth } from "../auth/AuthContext";
import { StatusBadge } from "../components/StatusBadge";
import { Toast, type ToastMessage } from "../components/Toast";
import { cambiarEstadoPedido, getMenu, getPedidosKds } from "../services/api";
import { createStompClient } from "../services/stomp";
import { dateTime, money } from "../services/format";
import { ETIQUETAS_ESTADO, type PedidoResponse, type Producto } from "../types";

const transitions: Record<string, string[]> = {
  REGISTRADO: ["POR_PREPARAR", "CANCELADO"],
  POR_PREPARAR: ["EN_PREPARACION", "CANCELADO"],
  EN_PREPARACION: ["LISTO_PARA_ENTREGA", "CANCELADO"],
  LISTO_PARA_ENTREGA: ["EN_CAMINO", "ENTREGADO"],
  EN_CAMINO: ["ENTREGADO"],
  ENTREGADO: [],
  CANCELADO: [],
};

function playAlert() {
  const AudioContextClass = window.AudioContext
    ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = 740;
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.16, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.42);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.44);
  oscillator.onended = () => void context.close();
}

export function KdsPage() {
  const { session } = useAuth();
  const [orders, setOrders] = useState<PedidoResponse[]>([]);
  const [products, setProducts] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastId = useRef(0);
  const alertedIds = useRef<Set<number>>(new Set());

  const showToast = useCallback((text: string, kind: ToastMessage["kind"] = "info") => {
    setToast({ id: ++toastId.current, text, kind });
  }, []);

  const fetchOrders = useCallback(async () => {
    if (!session) return;
    try {
      const [current, menu] = await Promise.all([getPedidosKds(session), getMenu(session)]);
      setOrders(current);
      setProducts(menu.productos);
      current.forEach(({ pedido }) => {
        if (pedido.alertaCritica810Min) alertedIds.current.add(pedido.idPedido);
      });
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo cargar el tablero KDS.");
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const receiveOrder = useCallback((message: IMessage) => {
    try {
      const incoming = JSON.parse(message.body) as PedidoResponse;
      if (incoming.pedido.alertaCritica810Min && !alertedIds.current.has(incoming.pedido.idPedido)) {
        alertedIds.current.add(incoming.pedido.idPedido);
        if (soundEnabled) playAlert();
        showToast(`Alerta crítica · ${incoming.pedido.codigoTicket} lleva entre 8 y 10 minutos.`, "error");
      } else if (!incoming.pedido.alertaCritica810Min) {
        alertedIds.current.delete(incoming.pedido.idPedido);
      }
      setOrders((previous) => {
        const remaining = previous.filter((item) => item.pedido.idPedido !== incoming.pedido.idPedido);
        if (["ENTREGADO", "CANCELADO"].includes(incoming.pedido.estadoPedido)) return remaining;
        return [...remaining, incoming].sort((a, b) => Date.parse(a.pedido.fechaHora) - Date.parse(b.pedido.fechaHora));
      });
    } catch {
      setError("Se recibió una actualización KDS con formato no reconocido.");
    }
  }, [showToast, soundEnabled]);

  useEffect(() => {
    if (!session) return;
    const client = createStompClient(
      session.token,
      () => {
        setLive(true);
        setError("");
        client.subscribe("/topic/kds", receiveOrder);
      },
      setError,
    );
    client.onDisconnect = () => setLive(false);
    return () => {
      setLive(false);
      void client.deactivate();
    };
  }, [session, receiveOrder]);

  async function changeStatus(order: PedidoResponse, estadoPedido: string) {
    if (!session) return;
    setBusyId(order.pedido.idPedido);
    try {
      const updated = await cambiarEstadoPedido(session, order.pedido.idPedido, estadoPedido);
      setOrders((previous) => previous
        .map((item) => item.pedido.idPedido === updated.pedido.idPedido ? updated : item)
        .filter((item) => !["ENTREGADO", "CANCELADO"].includes(item.pedido.estadoPedido)));
      showToast(`${order.pedido.codigoTicket}: ${ETIQUETAS_ESTADO[estadoPedido]}.`, "success");
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : "No se pudo cambiar el estado.", "error");
    } finally {
      setBusyId(null);
    }
  }

  const sortedOrders = [...orders].sort((a, b) => {
    if (a.pedido.alertaCritica810Min !== b.pedido.alertaCritica810Min) {
      return a.pedido.alertaCritica810Min ? -1 : 1;
    }
    return Date.parse(a.pedido.fechaHora) - Date.parse(b.pedido.fechaHora);
  });

  return (
    <div className="page-content kds-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow__line" /> OPERACIONES · COCINA</span>
          <h1>Tablero de cocina<span className="heading-period">.</span></h1>
          <p>Un buen servicio empieza con el ritmo correcto.</p>
        </div>
        <div className="kds-heading-actions">
          <span className={`connection-pill${live ? " is-live" : ""}`}><span className="pulse-dot" />{live ? "Actualización en vivo" : "Reconectando"}</span>
          <button className={`button ${soundEnabled ? "button--primary" : "button--secondary"}`} onClick={() => setSoundEnabled((value) => !value)}>
            <span aria-hidden="true">{soundEnabled ? "♫" : "♪"}</span> {soundEnabled ? "Sonido activo" : "Activar sonido"}
          </button>
        </div>
      </div>

      <div className="kds-summary">
        <div className="kds-summary__item"><span>EN COLA</span><strong>{orders.filter((item) => ["REGISTRADO", "POR_PREPARAR"].includes(item.pedido.estadoPedido)).length.toString().padStart(2, "0")}</strong></div>
        <div className="kds-summary__item"><span>EN PREPARACIÓN</span><strong>{orders.filter((item) => item.pedido.estadoPedido === "EN_PREPARACION").length.toString().padStart(2, "0")}</strong></div>
        <div className="kds-summary__item"><span>ALERTAS CRÍTICAS</span><strong className={orders.some((item) => item.pedido.alertaCritica810Min) ? "critical-number" : ""}>{orders.filter((item) => item.pedido.alertaCritica810Min).length.toString().padStart(2, "0")}</strong></div>
        <button className="kds-summary__refresh" onClick={() => void fetchOrders()}>Sincronizar tablero <span>↻</span></button>
      </div>

      {error && <div className="inline-alert inline-alert--error" role="alert">{error}<button onClick={() => void fetchOrders()}>Reintentar</button></div>}

      <div className="kds-list-heading"><div><span className="section-kicker">FLUJO ACTIVO</span><h2>Pedidos en marcha</h2></div><span className="section-count">{sortedOrders.length.toString().padStart(2, "0")} PEDIDOS</span></div>
      {loading ? <div className="empty-panel"><span className="loading-spinner" /><p>Cargando pedidos...</p></div> : sortedOrders.length === 0 ? (
        <div className="empty-panel empty-panel--wide"><span className="empty-panel__mark">✳</span><h3>Todo al día.</h3><p>Los nuevos pedidos aparecerán aquí en tiempo real.</p></div>
      ) : (
        <div className="kds-grid">
          {sortedOrders.map(({ pedido, detalles }) => {
            const allowed = transitions[pedido.estadoPedido] ?? [];
            const alert = pedido.alertaCritica810Min;
            return (
              <article className={`kds-card${alert ? " kds-card--alert" : ""}`} key={pedido.idPedido}>
                <div className="kds-card__top">
                  <div><span className="kds-ticket">{pedido.codigoTicket}</span><span className="kds-card__date">{dateTime(pedido.fechaHora)}</span></div>
                  {alert ? <span className="alert-chip"><span>!</span> 8–10 MIN</span> : <StatusBadge status={pedido.estadoPedido} />}
                </div>
                <div className="kds-card__info">
                  <div className="kds-card__type">{pedido.tipoEntrega.replace("_", " ")}{pedido.sinPlasticos && <span className="eco-mini">✳ SIN PLÁSTICOS</span>}</div>
                  <strong>{money(pedido.montoTotal)}</strong>
                </div>
                {pedido.referenciaEntrega && <p className="kds-reference"><span>⌖</span> {pedido.referenciaEntrega}</p>}
                <div className="kds-items">
                  {detalles.map((detail) => (
                    <div className="kds-item" key={detail.idDetalle}>
                      <span className="kds-item__quantity">{String(detail.cantidad).padStart(2, "0")}×</span>
                      <div><strong>{products.find((product) => product.idProducto === detail.idProducto)?.nombreProducto ?? `Producto #${detail.idProducto}`}</strong><span>{detail.personalizacionJson.pasos?.flatMap((step) => step.idInsumos).length ?? 0} personalizaciones</span></div>
                      <span>{money(detail.subtotal)}</span>
                    </div>
                  ))}
                </div>
                {pedido.inicioPreparacion && <div className="prep-timestamp"><span>Inicio de preparación</span><strong>{dateTime(pedido.inicioPreparacion)}</strong></div>}
                <div className="kds-card__footer">
                  <span className="kds-card__current">{pedido.estadoPedido.replaceAll("_", " ")}</span>
                  {allowed.length > 0 && (
                    <div className="kds-card__buttons">
                      {allowed.map((status) => (
                        <button key={status} className={`button ${status === "CANCELADO" ? "button--danger-quiet" : "button--primary"} button--small`} disabled={busyId === pedido.idPedido} onClick={() => void changeStatus({ pedido, detalles }, status)}>
                          {busyId === pedido.idPedido ? "Guardando..." : ETIQUETAS_ESTADO[status]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Toast toast={toast} dismiss={() => setToast(null)} />
    </div>
  );
}
