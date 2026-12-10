import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { IMessage } from "@stomp/stompjs";
import { useAuth } from "../auth/AuthContext";
import { Toast, type ToastMessage } from "../components/Toast";
import { fallbackMenuImage, menuImageFor } from "../services/menuImages";
import {
  configurarOferta,
  getMenu,
  getOfertasZeroWaste,
} from "../services/api";
import { createStompClient } from "../services/stomp";
import { humanize, money } from "../services/format";
import type { Insumo, MenuResponse, Producto } from "../types";

export function AdminPage() {
  const { session } = useAuth();
  const [menu, setMenu] = useState<MenuResponse>({ productos: [], insumos: [] });
  const [offers, setOffers] = useState<Producto[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [discount, setDiscount] = useState("20");
  const [stock, setStock] = useState("5");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      const [menuResponse, offersResponse] = await Promise.all([
        getMenu(session),
        getOfertasZeroWaste(session),
      ]);
      setMenu(menuResponse);
      setOffers(offersResponse);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo cargar el panel de administración.");
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const receiveOffer = useCallback((message: IMessage) => {
    try {
      const offer = JSON.parse(message.body) as Producto;
      setOffers((previous) => [offer, ...previous.filter((item) => item.idProducto !== offer.idProducto)]);
      setToast({ id: Date.now(), text: `Oferta actualizada: ${offer.nombreProducto}.`, kind: "success" });
    } catch {
      setError("Se recibió una actualización de oferta con formato no reconocido.");
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    const client = createStompClient(
      session.token,
      () => {
        setLive(true);
        client.subscribe("/topic/ofertas-zero-waste", receiveOffer);
      },
      setError,
    );
    client.onDisconnect = () => setLive(false);
    return () => {
      setLive(false);
      void client.deactivate();
    };
  }, [session, receiveOffer]);

  const ingredientsWithOrigin = useMemo(
    () => menu.insumos.filter((ingredient: Insumo) => Boolean(ingredient.origenRsu?.trim())),
    [menu.insumos],
  );
  const offerProducts = useMemo(() => {
    const all = new Map<number, Producto>();
    menu.productos.forEach((product) => all.set(product.idProducto, product));
    offers.forEach((product) => all.set(product.idProducto, product));
    return [...all.values()].sort((a, b) => a.nombreProducto.localeCompare(b.nombreProducto, "es"));
  }, [menu.productos, offers]);

  async function submitOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    const productId = Number(selectedId);
    const discountValue = Number(discount);
    const stockValue = Number(stock);
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isFinite(discountValue)
      || discountValue <= 0 || discountValue > 100 || !Number.isInteger(stockValue) || stockValue <= 0) {
      setToast({ id: Date.now(), text: "Revisa producto, descuento (1–100 %) y stock mayor que cero.", kind: "error" });
      return;
    }
    setBusy(true);
    try {
      const updated = await configurarOferta(session, productId, discountValue, stockValue);
      setOffers((previous) => [updated, ...previous.filter((item) => item.idProducto !== updated.idProducto)]);
      setToast({ id: Date.now(), text: `Oferta Zero Waste activada para ${updated.nombreProducto}.`, kind: "success" });
    } catch (reason) {
      setToast({ id: Date.now(), text: reason instanceof Error ? reason.message : "No se pudo configurar la oferta.", kind: "error" });
    } finally {
      setBusy(false);
    }
  }

  const categories = [...new Set(menu.productos.map((product) => product.categoria))];

  return (
    <div className="page-content admin-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow__line" /> ADMINISTRACIÓN · SOSTENIBILIDAD</span>
          <h1>Operar con <em>intención.</em></h1>
          <p>Visibilidad del menú, trazabilidad local y rescate Zero Waste.</p>
        </div>
        <div className={`connection-pill${live ? " is-live" : ""}`}><span className="pulse-dot" />{live ? "Ofertas en vivo" : "Conectando"}</div>
      </div>

      {error && <div className="inline-alert inline-alert--error" role="alert">{error}<button onClick={() => void refresh()}>Reintentar</button></div>}

      <div className="admin-metrics">
        <article className="metric-card"><span>PRODUCTOS ACTIVOS</span><strong>{menu.productos.length.toString().padStart(2, "0")}</strong><small>En {categories.length} categorías</small><span className="metric-card__mark">↗</span></article>
        <article className="metric-card metric-card--green"><span>INSUMOS TRAZABLES</span><strong>{ingredientsWithOrigin.length.toString().padStart(2, "0")}</strong><small>Con información de origen</small><span className="metric-card__mark">✳</span></article>
        <article className="metric-card metric-card--dark"><span>OFERTAS ZERO WASTE</span><strong>{offers.length.toString().padStart(2, "0")}</strong><small>Publicadas en el sistema</small><span className="metric-card__mark">0</span></article>
      </div>

      <div className="admin-grid">
        <section className="admin-panel menu-admin-panel">
          <div className="section-title-row"><div><span className="section-kicker">CATÁLOGO CONECTADO</span><h2>Menú digital</h2></div><span className="section-count">{categories.length.toString().padStart(2, "0")} CATEGORÍAS</span></div>
          <div className="catalog-list">
            {loading ? <div className="empty-panel"><span className="loading-spinner" /><p>Cargando catálogo...</p></div> : menu.productos.map((product) => (
              <article className="catalog-row" key={product.idProducto}>
                <img className="catalog-row__image" src={menuImageFor(product)} alt="" aria-hidden="true" loading="lazy" onError={fallbackMenuImage} />
                <div className="catalog-row__details"><strong>{product.nombreProducto}</strong><span>{product.categoria} · {product.disponible ? "Disponible" : "Pausado"}</span></div>
                <div className="catalog-row__price"><strong>{money(product.precio)}</strong>{product.esZeroWaste && <span>−{product.descuentoPorcentaje}% · {product.stockZeroWaste} uds.</span>}</div>
              </article>
            ))}
            {!loading && menu.productos.length === 0 && <p className="muted-copy">El menú no tiene productos disponibles.</p>}
          </div>
          <div className="admin-capability-note"><span>i</span><p>El backend actual permite consultar el menú y configurar ofertas Zero Waste; no expone operaciones para editar productos ni precios.</p></div>
        </section>

        <div className="admin-right-column">
          <section className="admin-panel waste-admin-panel">
            <div className="section-title-row"><div><span className="section-kicker">RESCATE NOCTURNO</span><h2>Zero Waste</h2></div><span className="zero-stamp">ZW</span></div>
            <p className="admin-panel__intro">Publica unidades limitadas con descuento para reducir merma. Horario de venta: 20:00–23:00.</p>
            <form className="offer-form" onSubmit={(event) => void submitOffer(event)}>
              <label className="field-label" htmlFor="offerProduct">Producto del menú</label>
              <select id="offerProduct" value={selectedId} onChange={(event) => setSelectedId(event.target.value)} required>
                <option value="">Selecciona un plato</option>
                {offerProducts.map((product) => <option key={product.idProducto} value={product.idProducto}>{product.nombreProducto}{product.esZeroWaste ? " · Zero Waste" : ""}</option>)}
              </select>
              <div className="offer-form__fields">
                <div><label className="field-label" htmlFor="discount">Descuento</label><div className="number-suffix"><input id="discount" type="number" min="0.01" max="100" step="0.01" value={discount} onChange={(event) => setDiscount(event.target.value)} required /><span>%</span></div></div>
                <div><label className="field-label" htmlFor="stock">Unidades</label><div className="number-suffix"><input id="stock" type="number" min="1" step="1" value={stock} onChange={(event) => setStock(event.target.value)} required /><span>uds.</span></div></div>
              </div>
              <button className="button button--primary button--wide" type="submit" disabled={busy || offerProducts.length === 0}>{busy ? "Publicando..." : "Publicar oferta"}<span>↗</span></button>
            </form>
            {offers.length > 0 && <div className="active-offers"><span className="section-kicker">OFERTAS REGISTRADAS</span>{offers.map((offer) => <div className="active-offer" key={offer.idProducto}><img src={menuImageFor(offer)} alt="" aria-hidden="true" loading="lazy" onError={fallbackMenuImage} /><span>{offer.nombreProducto}</span><strong>−{offer.descuentoPorcentaje}%</strong><small>{offer.stockZeroWaste} uds.</small></div>)}</div>}
          </section>

          <section className="admin-panel trace-panel">
            <div className="section-title-row"><div><span className="section-kicker">ORIGEN Y CUIDADO</span><h2>Trazabilidad RSU</h2></div><span className="trace-icon">⌖</span></div>
            {ingredientsWithOrigin.length === 0 ? <p className="muted-copy">No hay información de origen disponible.</p> : (
              <div className="trace-list">
                {ingredientsWithOrigin.map((ingredient) => (
                  <article className="trace-item" key={ingredient.idInsumo}>
                    <span className="trace-item__marker">✳</span>
                    <div><strong>{ingredient.nombre}</strong><span>{humanize(ingredient.categoriaPaso)} · {ingredient.esGratuito ? "Incluido" : money(Number(ingredient.precioAdicional))}</span><p>{ingredient.origenRsu}</p></div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
      <Toast toast={toast} dismiss={() => setToast(null)} />
    </div>
  );
}
