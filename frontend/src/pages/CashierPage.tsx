import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthContext";
import { Toast, type ToastMessage } from "../components/Toast";
import { emitirComprobante, getPedidosPendientesCobro } from "../services/api";
import { dateTime, money } from "../services/format";
import { ETIQUETAS_ESTADO, type ComprobantePago, type Pedido } from "../types";

export function CashierPage() {
  const { session } = useAuth();
  const [idPedido, setIdPedido] = useState("");
  const [metodoPago, setMetodoPago] = useState("YAPE");
  const [estadoPago, setEstadoPago] = useState("APROBADO");
  const [busy, setBusy] = useState(false);
  const [receipts, setReceipts] = useState<ComprobantePago[]>([]);
  const [activeOrders, setActiveOrders] = useState<Pedido[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const refreshActiveOrders = useCallback(async () => {
    if (!session) return;
    try {
      const current = await getPedidosPendientesCobro(session);
      setActiveOrders(current);
      setOrdersError("");
    } catch (reason) {
      setOrdersError(reason instanceof Error ? reason.message : "No se pudieron cargar los pedidos en preparación.");
    } finally {
      setOrdersLoading(false);
    }
  }, [session]);

  useEffect(() => {
    void refreshActiveOrders();
    const timer = window.setInterval(() => void refreshActiveOrders(), 15000);
    return () => window.clearInterval(timer);
  }, [refreshActiveOrders]);

  function selectOrder(order: Pedido) {
    setIdPedido(String(order.idPedido));
    setToast({ id: Date.now(), text: `${order.codigoTicket} seleccionado.`, kind: "info" });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    const orderId = Number(idPedido);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      setToast({ id: Date.now(), text: "Ingresa un ID de pedido válido.", kind: "error" });
      return;
    }
    setBusy(true);
    try {
      const receipt = await emitirComprobante(session, orderId, metodoPago, estadoPago);
      setReceipts((previous) => [receipt, ...previous.filter((item) => item.idComprobante !== receipt.idComprobante)]);
      setIdPedido("");
      setToast({ id: Date.now(), text: `Comprobante ${receipt.numeroComprobante} emitido.`, kind: "success" });
    } catch (reason) {
      setToast({ id: Date.now(), text: reason instanceof Error ? reason.message : "No se pudo emitir el comprobante.", kind: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-content cashier-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow__line" /> OPERACIONES · CAJA</span>
          <h1>Cada cuenta, <em>en orden.</em></h1>
          <p>Registra el pago y emite el comprobante del pedido.</p>
        </div>
        <span className="cashier-stamp"><span>CAJA</span><strong>01</strong></span>
      </div>

      <div className="cashier-layout">
        <section className="cashier-form-card">
          <div className="card-overline"><span>01</span><span>EMISIÓN DE COMPROBANTE</span></div>
          <h2>Registrar pago<span className="heading-period">.</span></h2>
          <p className="form-card-intro">Selecciona un pedido pendiente de cobro o ingresa su ID manualmente.</p>
          <section className="cashier-queue" aria-labelledby="cashier-queue-title">
            <div className="cashier-queue__heading">
              <div><span className="section-kicker">PEDIDOS SIN COMPROBANTE</span><h3 id="cashier-queue-title">Pedidos activos</h3></div>
              <button className="text-button" type="button" onClick={() => void refreshActiveOrders()}>Actualizar ↻</button>
            </div>
            {ordersLoading ? (
              <div className="cashier-queue__empty"><span className="loading-spinner" /> Cargando pedidos...</div>
            ) : ordersError ? (
              <div className="cashier-queue__empty cashier-queue__empty--error" role="alert">{ordersError}<button type="button" onClick={() => void refreshActiveOrders()}>Reintentar</button></div>
            ) : activeOrders.length === 0 ? (
              <div className="cashier-queue__empty">No hay pedidos pendientes de cobro. Puedes ingresar el ID manualmente.</div>
            ) : (
              <div className="cashier-queue__list">
                {activeOrders.map((order) => (
                  <button
                    type="button"
                    key={order.idPedido}
                    className={`cashier-order-option${idPedido === String(order.idPedido) ? " is-selected" : ""}`}
                    onClick={() => selectOrder(order)}
                    aria-pressed={idPedido === String(order.idPedido)}
                  >
                    <span className="cashier-order-option__id">#{order.idPedido}</span>
                    <span className="cashier-order-option__details"><strong>{order.codigoTicket}</strong><small>{ETIQUETAS_ESTADO[order.estadoPedido] ?? order.estadoPedido} · {order.tipoEntrega.replaceAll("_", " ")}{order.referenciaEntrega ? ` · ${order.referenciaEntrega}` : ""} · {dateTime(order.fechaHora)}</small></span>
                    <span className="cashier-order-option__total">{money(order.montoTotal)}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
          <form onSubmit={(event) => void submit(event)} className="cashier-form">
            <label htmlFor="orderId" className="field-label">ID del pedido</label>
            <div className="order-id-input"><span>#</span><input id="orderId" type="number" min="1" step="1" value={idPedido} onChange={(event) => setIdPedido(event.target.value)} placeholder="Ej. 104" required /></div>
            <label htmlFor="paymentMethod" className="field-label">Método de pago</label>
            <select id="paymentMethod" value={metodoPago} onChange={(event) => setMetodoPago(event.target.value)}>
              <option value="YAPE">YAPE</option>
              <option value="PLIN">PLIN</option>
              <option value="TARJETA">TARJETA</option>
            </select>
            <label className="field-label">Resultado del pago</label>
            <div className="payment-outcomes">
              <button type="button" className={`payment-outcome${estadoPago === "APROBADO" ? " is-selected" : ""}`} onClick={() => setEstadoPago("APROBADO")}><span className="outcome-icon">✓</span><span><strong>Aprobado</strong><small>Pago confirmado</small></span></button>
              <button type="button" className={`payment-outcome${estadoPago === "RECHAZADO" ? " is-selected" : ""}`} onClick={() => setEstadoPago("RECHAZADO")}><span className="outcome-icon outcome-icon--reject">×</span><span><strong>Rechazado</strong><small>Pago no confirmado</small></span></button>
            </div>
            <button type="submit" className="button button--primary button--wide cashier-submit" disabled={busy}>{busy ? "Registrando..." : "Emitir comprobante"}<span>↗</span></button>
          </form>
          <div className="cashier-api-note"><span>i</span><p>El backend acepta un comprobante por pedido. Si el pedido ya tiene uno, el sistema impedirá duplicarlo.</p></div>
        </section>

        <section className="cashier-receipts">
          <div className="section-title-row"><div><span className="section-kicker">EN ESTA SESIÓN</span><h2>Comprobantes emitidos</h2></div><span className="section-count">{receipts.length.toString().padStart(2, "0")} REGISTROS</span></div>
          {receipts.length === 0 ? (
            <div className="empty-panel empty-panel--receipt"><span className="empty-panel__mark">₊</span><h3>Tu registro está listo.</h3><p>Los comprobantes que emitas aparecerán aquí.</p></div>
          ) : (
            <div className="receipt-list">
              {receipts.map((receipt) => (
                <article className="receipt-card" key={receipt.idComprobante}>
                  <div className="receipt-card__icon">{receipt.estadoPago === "APROBADO" ? "✓" : "×"}</div>
                  <div className="receipt-card__main"><span>{receipt.numeroComprobante}</span><strong>Pedido #{receipt.idPedido}</strong><small>{dateTime(receipt.fechaEmision)} · {receipt.metodoPago}</small></div>
                  <div className="receipt-card__amount"><strong>{money(receipt.montoPagado)}</strong><span className={`receipt-status receipt-status--${receipt.estadoPago.toLowerCase()}`}>{receipt.estadoPago}</span></div>
                </article>
              ))}
            </div>
          )}
          <div className="cashier-limitation"><span className="cashier-limitation__mark">↻</span><div><strong>Pedidos sin comprobante</strong><p>La lista incluye pedidos en cualquier etapa que aún no tengan comprobante. El ID manual sigue disponible.</p></div></div>
        </section>
      </div>
      <Toast toast={toast} dismiss={() => setToast(null)} />
    </div>
  );
}
