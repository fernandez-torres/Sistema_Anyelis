import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useFavorites } from "../auth/FavoritesContext";
import { Icon } from "../components/Icon";
import { StatusBadge } from "../components/StatusBadge";
import { Toast, type ToastMessage } from "../components/Toast";
import {
  apiRequest,
  getMenu,
  getPedidosCliente,
} from "../services/api";
import { createStompClient } from "../services/stomp";
import { dateTime, money } from "../services/format";
import { fallbackMenuImage, menuImageFor } from "../services/menuImages";
import {
  CATEGORIAS_PASO,
  ETIQUETAS_ESTADO,
  ETIQUETAS_PASO,
  type Insumo,
  type LineaPedido,
  type MenuResponse,
  type PedidoResponse,
  type PasoPedido,
  type Producto,
} from "../types";
import type { IMessage } from "@stomp/stompjs";

const CATEGORIAS_MENU = ["Todos", "Pollo Broaster", "Salchipapas", "Mostritos", "Bebidas", "Promociones"];

function isFreeIngredientText(text: string, ingredients: Insumo[]) {
  const normalized = text.trim().toLocaleLowerCase("es");
  if (!normalized) return false;
  return ingredients
    .filter((ingredient) => ingredient.esGratuito)
    .some((ingredient) => {
      const name = ingredient.nombre.toLocaleLowerCase("es");
      return normalized.includes(name) || name.includes(normalized);
    });
}

function productPrice(product: Producto) {
  if (!product.esZeroWaste) return product.precio;
  return product.precio * (1 - Number(product.descuentoPorcentaje) / 100);
}

function isBeverageProduct(product: Producto) {
  return product.categoria.trim().toLocaleLowerCase("es") === "bebidas";
}

function lineSubtotal(line: LineaPedido, products: Producto[], ingredients: Insumo[]) {
  const product = products.find((item) => item.idProducto === line.idProducto);
  if (!product) return 0;
  const extra = line.pasos.reduce((total, step) => total + step.idInsumos.reduce((sum, id) => {
    const ingredient = ingredients.find((item) => item.idInsumo === id);
    return sum + (ingredient && !ingredient.esGratuito ? Number(ingredient.precioAdicional) : 0);
  }, 0), 0);
  return (productPrice(product) + extra) * line.cantidad;
}

const ORDER_STAGES = [
  { state: "REGISTRADO", label: "Recibido" },
  { state: "POR_PREPARAR", label: "En cola" },
  { state: "EN_PREPARACION", label: "En cocina" },
  { state: "LISTO_PARA_ENTREGA", label: "Listo" },
  { state: "EN_CAMINO", label: "En camino" },
  { state: "ENTREGADO", label: "Entregado" },
];

const ORDER_PROGRESS: Record<string, number> = {
  REGISTRADO: 0,
  POR_PREPARAR: 1,
  EN_PREPARACION: 2,
  LISTO_PARA_ENTREGA: 3,
  EN_CAMINO: 4,
  ENTREGADO: 5,
  CANCELADO: 6,
};

function mergeOrderHistory(previous: PedidoResponse[], incoming: PedidoResponse[]): PedidoResponse[] {
  const merged = new Map(previous.map((order) => [order.pedido.idPedido, order]));
  for (const order of incoming) {
    const current = merged.get(order.pedido.idPedido);
    const currentProgress = current ? ORDER_PROGRESS[current.pedido.estadoPedido] ?? -1 : -1;
    const incomingProgress = ORDER_PROGRESS[order.pedido.estadoPedido] ?? -1;
    if (!current || incomingProgress >= currentProgress) {
      merged.set(order.pedido.idPedido, order);
    }
  }
  return [...merged.values()].sort(
    (a, b) => Date.parse(b.pedido.fechaHora) - Date.parse(a.pedido.fechaHora),
  );
}

function OrderProgress({ order }: { order: PedidoResponse }) {
  const { pedido } = order;
  const canceled = pedido.estadoPedido === "CANCELADO";
  const currentIndex = ORDER_STAGES.findIndex((stage) => stage.state === pedido.estadoPedido);
  const label = ETIQUETAS_ESTADO[pedido.estadoPedido] ?? pedido.estadoPedido;

  if (canceled) {
    return (
      <div className="order-progress order-progress--canceled">
        <div className="order-progress__headline">
          <div><span className="section-kicker">ESTADO DEL PEDIDO</span><strong>Pedido cancelado</strong></div>
          <span className="order-progress__state">CANCELADO</span>
        </div>
        <p>Si necesitas ayuda con este pedido, comunícate con el equipo de Angely’s.</p>
      </div>
    );
  }

  return (
    <div className="order-progress">
      <div className="order-progress__headline">
        <div>
          <span className="section-kicker">ESTADO ACTUAL · {pedido.codigoTicket}</span>
          <strong>{label}</strong>
        </div>
        <span className="order-progress__state">{pedido.estadoPedido}</span>
      </div>
      <div className="order-progress__track" aria-label={`Etapa actual: ${label}`}>
        {ORDER_STAGES.map((stage, index) => (
          <div
            className={`order-progress__step${index < currentIndex ? " is-done" : ""}${index === currentIndex ? " is-current" : ""}`}
            key={stage.state}
            aria-current={index === currentIndex ? "step" : undefined}
          >
            <span className="order-progress__marker">{index < currentIndex ? "✓" : index + 1}</span>
            <span className="order-progress__label">{stage.label}</span>
          </div>
        ))}
      </div>
      <div className="order-progress__footer">
        <span>{pedido.tipoEntrega.replaceAll("_", " ")} · Pedido {dateTime(pedido.fechaHora)}</span>
        <strong>{money(pedido.montoTotal)}</strong>
      </div>
    </div>
  );
}

export function ClientPage() {
  const { session } = useAuth();
  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites();
  const [searchParams, setSearchParams] = useSearchParams();
  const [menu, setMenu] = useState<MenuResponse>({ productos: [], insumos: [] });
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState("");
  const [history, setHistory] = useState<PedidoResponse[]>([]);
  const hasActiveOrder = history.some(
    ({ pedido }) => !["ENTREGADO", "CANCELADO"].includes(pedido.estadoPedido),
  );
  const favoritesOnly = searchParams.get("favoritos") === "1";
  const [category, setCategory] = useState(() => {
    const requested = searchParams.get("categoria");
    return requested && CATEGORIAS_MENU.includes(requested) ? requested : "Todos";
  });
  const [activeProduct, setActiveProduct] = useState<Producto | null>(null);
  const [draftSteps, setDraftSteps] = useState<PasoPedido[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [stepSelection, setStepSelection] = useState<number[]>([]);
  const [stepNote, setStepNote] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [beverageQuantities, setBeverageQuantities] = useState<Record<number, number>>({});
  const [cart, setCart] = useState<LineaPedido[]>([]);
  const [beverageNotice, setBeverageNotice] = useState("");
  const [supplementOrderId, setSupplementOrderId] = useState<number | null>(null);
  const [suggestionOrderId, setSuggestionOrderId] = useState<number | null>(null);
  const [deliveryType, setDeliveryType] = useState("DELIVERY");
  const [reference, setReference] = useState("");
  const [sinPlasticos, setSinPlasticos] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [live, setLive] = useState(false);
  const [liveError, setLiveError] = useState("");
  const notificationId = useRef(0);

  const showToast = useCallback((text: string, kind: ToastMessage["kind"] = "info") => {
    setToast({ id: ++notificationId.current, text, kind });
  }, []);

  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      const [menuResponse, orders] = await Promise.all([getMenu(session), getPedidosCliente(session)]);
      setMenu(menuResponse);
      setHistory((previous) => mergeOrderHistory(previous, orders));
      setMenuError("");
    } catch (reason) {
      setMenuError(reason instanceof Error ? reason.message : "No se pudo cargar el menú.");
    } finally {
      setMenuLoading(false);
    }
  }, [session]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const refreshOrders = useCallback(async () => {
    if (!session) return;
    try {
      const orders = await getPedidosCliente(session);
      setHistory((previous) => mergeOrderHistory(previous, orders));
    } catch (reason) {
      setMenuError(reason instanceof Error ? reason.message : "No se pudo actualizar el estado de tus pedidos.");
    }
  }, [session]);

  useEffect(() => {
    if (!session || !hasActiveOrder) return;
    const timer = window.setInterval(() => void refreshOrders(), 5000);
    return () => window.clearInterval(timer);
  }, [hasActiveOrder, refreshOrders, session]);

  useEffect(() => {
    const requested = searchParams.get("categoria");
    const nextCategory = requested && CATEGORIAS_MENU.includes(requested) ? requested : "Todos";
    if (nextCategory !== category) {
      setCategory(nextCategory);
    }
  }, [searchParams, category]);

  const handleLiveMessage = useCallback((message: IMessage) => {
    try {
      const order = JSON.parse(message.body) as PedidoResponse;
      setHistory((previous) => mergeOrderHistory(previous, [order]));
      showToast(`Actualización del pedido ${order.pedido.codigoTicket}.`, "success");
    } catch {
      setLiveError("Se recibió una actualización de pedido con un formato no reconocido.");
    }
  }, [showToast]);

  useEffect(() => {
    if (!session) return;
    const client = createStompClient(
      session.token,
      () => {
        setLive(true);
        setLiveError("");
        client.subscribe("/user/queue/pedidos", handleLiveMessage);
        void refreshOrders();
      },
      setLiveError,
    );
    client.onDisconnect = () => setLive(false);
    return () => {
      setLive(false);
      void client.deactivate();
    };
  }, [session, handleLiveMessage, refreshOrders]);

  const visibleProducts = useMemo(() => menu.productos.filter((product) => (
    (category === "Todos" || product.categoria === category)
      && product.disponible
      && (!product.esZeroWaste || product.stockZeroWaste > 0)
      && (!favoritesOnly || favoriteIds.includes(product.idProducto))
  )), [menu.productos, category, favoritesOnly, favoriteIds]);
  const beverages = menu.productos.filter((product) => isBeverageProduct(product) && product.disponible);
  const activeOrders = history.filter(
    ({ pedido }) => !["ENTREGADO", "CANCELADO"].includes(pedido.estadoPedido),
  );
  const cartHasMainDish = cart.some((line) => {
    const product = menu.productos.find((item) => item.idProducto === line.idProducto);
    return product !== undefined && !isBeverageProduct(product);
  });
  const supplementOrder = activeOrders.find(({ pedido }) => pedido.idPedido === supplementOrderId)
    ?? null;
  const suggestedOrder = activeOrders.find(({ pedido }) => pedido.idPedido === suggestionOrderId)
    ?? activeOrders[0]
    ?? null;
  const total = cart.reduce((sum, line) => sum + lineSubtotal(line, menu.productos, menu.insumos), 0);
  const currentStep = CATEGORIAS_PASO[stepIndex];
  const stepIngredients = menu.insumos.filter((ingredient) => ingredient.categoriaPaso === currentStep && ingredient.activo);
  const textBlocksFree = isFreeIngredientText(stepNote, menu.insumos);

  function addBeverageToCart(product: Producto, amount = 1, preferredOrderId?: number) {
    const hasMainDish = cart.some((line) => {
      const item = menu.productos.find((candidate) => candidate.idProducto === line.idProducto);
      return item !== undefined && !isBeverageProduct(item);
    });
    const orderToSupplement = activeOrders.find(({ pedido }) => (
      pedido.idPedido === (preferredOrderId ?? supplementOrderId)
    )) ?? activeOrders[0];

    if (!hasMainDish && !orderToSupplement) {
      const message = "Para pedir una bebida suelta, primero agrega un platillo o realiza un pedido que siga activo.";
      setBeverageNotice(message);
      showToast(message, "error");
      return;
    }

    if (!hasMainDish && orderToSupplement) {
      setSupplementOrderId(orderToSupplement.pedido.idPedido);
      setDeliveryType(orderToSupplement.pedido.tipoEntrega);
      setReference(orderToSupplement.pedido.referenciaEntrega ?? "");
      setSinPlasticos(orderToSupplement.pedido.sinPlasticos);
    } else {
      setSupplementOrderId(null);
    }

    setCart((previous) => {
      const existing = previous.findIndex((line) => line.idProducto === product.idProducto);
      if (existing < 0) {
        return [...previous, { idProducto: product.idProducto, cantidad: amount, pasos: [] }];
      }
      return previous.map((line, index) => index === existing
        ? { ...line, cantidad: line.cantidad + amount }
        : line);
    });
    setBeverageNotice("");
    showToast(`${product.nombreProducto} añadido sin personalización.`, "success");
  }

  function adjustBeverageQuantity(productId: number, amount: number) {
    setBeverageQuantities((previous) => ({
      ...previous,
      [productId]: Math.max(1, (previous[productId] ?? 1) + amount),
    }));
  }

  function startCustomization(product: Producto) {
    const productIsBeverage = isBeverageProduct(product);
    if (productIsBeverage) {
      addBeverageToCart(product, beverageQuantities[product.idProducto] ?? 1);
      return;
    }
    setActiveProduct(product);
    setDraftSteps([]);
    setStepIndex(0);
    setStepSelection([]);
    setStepNote("");
    setQuantity(1);
  }

  function resetCustomization() {
    setActiveProduct(null);
    setDraftSteps([]);
    setStepIndex(0);
    setStepSelection([]);
    setStepNote("");
  }

  function advanceStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (textBlocksFree) return;
    const nextStep: PasoPedido = {
      categoriaPaso: currentStep,
      idInsumos: stepSelection,
      textoLibre: stepNote.trim(),
    };
    const allSteps = [...draftSteps, nextStep];
    if (stepIndex === CATEGORIAS_PASO.length - 1 && activeProduct) {
      setCart((previous) => [...previous, {
        idProducto: activeProduct.idProducto,
        cantidad: quantity,
        pasos: allSteps,
      }]);
      setSupplementOrderId(null);
      setBeverageNotice("");
      showToast(`${activeProduct.nombreProducto} añadido a tu pedido.`, "success");
      resetCustomization();
      return;
    }
    setDraftSteps(allSteps);
    setStepIndex((previous) => previous + 1);
    setStepSelection([]);
    setStepNote("");
  }

  function moveBackStep() {
    if (stepIndex === 0) {
      resetCustomization();
      return;
    }
    const previousSteps = draftSteps.slice(0, -1);
    const previousSelection = draftSteps[draftSteps.length - 1]?.idInsumos ?? [];
    const previousNote = draftSteps[draftSteps.length - 1]?.textoLibre ?? "";
    setDraftSteps(previousSteps);
    setStepIndex((previous) => previous - 1);
    setStepSelection(previousSelection);
    setStepNote(previousNote);
  }

  function toggleIngredient(id: number) {
    setStepSelection((previous) => previous.includes(id)
      ? previous.filter((ingredientId) => ingredientId !== id)
      : [...previous, id]);
  }

  function removeLine(index: number) {
    if (cart.length === 1) setSupplementOrderId(null);
    setCart((previous) => previous.filter((_, lineIndex) => lineIndex !== index));
  }

  function changeCategory(value: string) {
    setCategory(value);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("favoritos");
    if (value === "Todos") nextParams.delete("categoria");
    else nextParams.set("categoria", value);
    setSearchParams(nextParams, { replace: true });
  }

  async function submitOrder() {
    if (!session || cart.length === 0 || placingOrder) return;
    const hasMainDish = cart.some((line) => {
      const product = menu.productos.find((item) => item.idProducto === line.idProducto);
      return product !== undefined && !isBeverageProduct(product);
    });
    const orderToSupplement = hasMainDish
      ? null
      : activeOrders.find(({ pedido }) => pedido.idPedido === supplementOrderId) ?? activeOrders[0];
    if (!hasMainDish && !orderToSupplement) {
      const message = "No hay un pedido activo para vincular esta bebida. Agrega un platillo o realiza otro pedido.";
      setBeverageNotice(message);
      showToast(message, "error");
      return;
    }
    setPlacingOrder(true);
    try {
      const payload = {
        tipoEntrega: deliveryType,
        referenciaEntrega: [
          reference.trim(),
          orderToSupplement
            ? `Bebida adicional del ticket ${orderToSupplement.pedido.codigoTicket}`
            : "",
        ].filter(Boolean).join(" · ") || null,
        sinPlasticos,
        lineas: cart.map((line) => ({
          idProducto: line.idProducto,
          cantidad: line.cantidad,
          pasos: line.pasos,
        })),
      };
      const order = await apiRequest<PedidoResponse>("/api/pedidos", session, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setCart([]);
      setReference("");
      setHistory((previous) => mergeOrderHistory(previous, [order]));
      setSupplementOrderId(null);
      if (hasMainDish) setSuggestionOrderId(order.pedido.idPedido);
      else if (orderToSupplement) setSuggestionOrderId(orderToSupplement.pedido.idPedido);
      showToast(
        orderToSupplement
          ? `Bebida registrada en ticket separado ${order.pedido.codigoTicket}, vinculada a ${orderToSupplement.pedido.codigoTicket}.`
          : `Pedido ${order.pedido.codigoTicket} confirmado.`,
        "success",
      );
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : "No se pudo confirmar el pedido.", "error");
    } finally {
      setPlacingOrder(false);
    }
  }

  const zeroWasteProducts = menu.productos.filter((product) => product.esZeroWaste && product.stockZeroWaste > 0);
  const latestOrder = history[0]?.pedido;
  const trackableOrder = history.find(({ pedido }) => !["ENTREGADO", "CANCELADO"].includes(pedido.estadoPedido))
    ?? history[0];

  return (
    <div className="page-content client-page">
      <div className="page-heading client-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow__line" /> PEDIDOS ANTICIPADOS · MENÚ DIGITAL</span>
          <h1>Hola, {session?.nombre.split(" ")[0] ?? "bienvenido"}<span className="heading-period">.</span></h1>
          <p>Un antojo bien armado empieza aquí.</p>
        </div>
        <div className={`connection-pill${live ? " is-live" : ""}`}>
          <span className="pulse-dot" /> {live ? "Pedidos en vivo" : "Conectando pedidos"}
        </div>
      </div>

      {menuError && <div className="inline-alert inline-alert--error" role="alert">{menuError}<button onClick={() => void refresh()}>Reintentar</button></div>}
      {liveError && <div className="inline-alert inline-alert--warning">{liveError}</div>}

      {trackableOrder && <OrderProgress order={trackableOrder} />}

      {zeroWasteProducts.length > 0 && (
        <section className="waste-banner" id="zero-waste">
          <div className="waste-banner__symbol"><Icon name="leaf" size={22} /></div>
          <div className="waste-banner__copy">
            <span className="waste-banner__eyebrow">RESCATE NOCTURNO · ZERO WASTE</span>
            <strong>Bueno para ti.<br />Mejor para el planeta.</strong>
            <span>Descuento especial · stock limitado · disponible de 20:00 a 23:00</span>
          </div>
          <div className="waste-banner__offers">
            {zeroWasteProducts.slice(0, 2).map((product) => (
              <button key={product.idProducto} className="waste-offer" onClick={() => startCustomization(product)}>
                <img className="waste-offer__image" src={menuImageFor(product)} alt="" aria-hidden="true" onError={fallbackMenuImage} />
                <span>{product.nombreProducto}</span>
                <strong>{product.descuentoPorcentaje}% <small>OFF</small></strong>
                <span>{product.stockZeroWaste} unidades <span aria-hidden="true">↗</span></span>
              </button>
            ))}
          </div>
          <span className="waste-banner__watermark" aria-hidden="true">0</span>
        </section>
      )}

      <div className="client-layout">
        <section className="menu-section" id="menu">
          <div className="section-title-row">
            <div>
              <span className="section-kicker">{favoritesOnly ? "TU SELECCIÓN" : "HECHO AL MOMENTO"}</span>
              <h2>{favoritesOnly && <Icon name="heart" size={19} />} {favoritesOnly ? "Tus favoritos" : "El menú"}</h2>
            </div>
            <span className="section-count">{visibleProducts.length.toString().padStart(2, "0")} PLATOS</span>
          </div>
          {favoritesOnly && <button className="favorite-filter-clear" type="button" onClick={() => changeCategory("Todos")}>Ver todo el menú</button>}
          <div className="category-tabs" role="tablist" aria-label="Categorías de menú">
            {CATEGORIAS_MENU.map((item) => (
              <button key={item} role="tab" aria-selected={category === item} className={`category-tab${category === item ? " is-selected" : ""}`} onClick={() => changeCategory(item)}>{item}</button>
            ))}
          </div>
          {beverageNotice && <div className="inline-alert inline-alert--warning" role="alert">{beverageNotice}<button type="button" onClick={() => setBeverageNotice("")}>Entendido</button></div>}

          {menuLoading ? (
            <div className="empty-panel"><span className="loading-spinner" /><p>Preparando el menú...</p></div>
          ) : visibleProducts.length === 0 ? (
            <div className="empty-panel">
              <span className="empty-panel__mark">{favoritesOnly ? <Icon name="heart" size={28} /> : "∅"}</span>
              <h3>{favoritesOnly ? "Todavía no tienes favoritos." : "Sin platos en esta categoría"}</h3>
              <p>{favoritesOnly ? "Marca el corazón de un plato y lo encontrarás aquí." : "Prueba otra categoría o vuelve más tarde."}</p>
            </div>
          ) : (
            <div className="product-grid">
              {visibleProducts.map((product, index) => {
                const imageUrl = menuImageFor(product);
                return (
                <article className={`product-card${product.esZeroWaste ? " product-card--waste" : ""}`} key={product.idProducto}>
                  <div className={`product-card__visual product-card__visual--${index % 4}${imageUrl ? " product-card__visual--image" : ""}`}>
                    <span className="product-card__category">{product.categoria}</span>
                    <span className="product-card__number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="product-card__glyph" aria-hidden="true">{["✳", "◒", "⌁", "✦"][index % 4]}</span>
                    <img className="product-card__image" src={imageUrl} alt={`Fotografía de ${product.nombreProducto}`} loading="lazy" onError={fallbackMenuImage} />
                    {product.esZeroWaste && <span className="product-card__eco">ZERO WASTE</span>}
                  </div>
                  <div className="product-card__body">
                    <div className="product-card__title-row">
                      <h3>{product.nombreProducto}</h3>
                      <button
                        type="button"
                        className={`product-card__favorite${isFavorite(product.idProducto) ? " is-favorite" : ""}`}
                        aria-label={`${isFavorite(product.idProducto) ? "Quitar de" : "Añadir a"} favoritos: ${product.nombreProducto}`}
                        aria-pressed={isFavorite(product.idProducto)}
                        onClick={() => toggleFavorite(product.idProducto)}
                      >
                        <Icon name="heart" size={20} />
                      </button>
                      {product.esZeroWaste && <span className="discount-tag">−{product.descuentoPorcentaje}%</span>}
                    </div>
                    <p>{product.descripcion}</p>
                    <div className="product-card__footer">
                      <span className="product-price">{money(productPrice(product))}{product.esZeroWaste && <del>{money(product.precio)}</del>}</span>
                      {product.esZeroWaste && <span className="stock-tag">Quedan {product.stockZeroWaste}</span>}
                      {isBeverageProduct(product) ? (
                        <div className="beverage-add-controls">
                          <div className="beverage-quantity" aria-label={`Cantidad de ${product.nombreProducto}`}>
                            <button
                              type="button"
                              aria-label={`Reducir cantidad de ${product.nombreProducto}`}
                              disabled={(beverageQuantities[product.idProducto] ?? 1) <= 1}
                              onClick={() => adjustBeverageQuantity(product.idProducto, -1)}
                            >−</button>
                            <output>{beverageQuantities[product.idProducto] ?? 1}</output>
                            <button
                              type="button"
                              aria-label={`Aumentar cantidad de ${product.nombreProducto}`}
                              onClick={() => adjustBeverageQuantity(product.idProducto, 1)}
                            >+</button>
                          </div>
                          <button
                            type="button"
                            className="add-button"
                            onClick={() => addBeverageToCart(product, beverageQuantities[product.idProducto] ?? 1)}
                            aria-label={`Agregar ${product.nombreProducto} al carrito`}
                          >Agregar</button>
                        </div>
                      ) : (
                        <button className="add-button" onClick={() => startCustomization(product)} aria-label={`Personalizar ${product.nombreProducto}`}><span>+</span> Armar</button>
                      )}
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="order-column">
          <section className="order-card">
            <div className="order-card__header">
              <div><span className="section-kicker">TU SELECCIÓN</span><h2>Tu pedido<span className="heading-period">.</span></h2></div>
              <span className="cart-count">{cart.reduce((sum, item) => sum + item.cantidad, 0).toString().padStart(2, "0")}</span>
            </div>
            {cart.length === 0 ? (
              <div className="cart-empty"><span className="cart-empty__icon">＋</span><strong>Tu mesa está lista.</strong><span>Elige algo rico del menú para empezar.</span></div>
            ) : (
              <div className="cart-lines">
                {cart.map((line, index) => {
                  const product = menu.productos.find((item) => item.idProducto === line.idProducto);
                  if (!product) return null;
                  const personalization = line.pasos
                    .flatMap((step) => step.idInsumos.map((id) => menu.insumos.find((item) => item.idInsumo === id)?.nombre))
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <div className="cart-line" key={`${line.idProducto}-${index}`}>
                      <div className="cart-line__main"><span className="cart-line__quantity">{String(line.cantidad).padStart(2, "0")}×</span><div><strong>{product.nombreProducto}</strong><span>{isBeverageProduct(product) ? "Bebida · sin personalización" : personalization || "A tu gusto"}</span></div></div>
                      <div className="cart-line__price"><strong>{money(lineSubtotal(line, menu.productos, menu.insumos))}</strong><button onClick={() => removeLine(index)} aria-label={`Quitar ${product.nombreProducto}`}>×</button></div>
                    </div>
                  );
                })}
              </div>
            )}

            {cart.length === 0 && suggestedOrder && beverages.length > 0 && (
              <section className="beverage-suggestion beverage-suggestion--after-order" aria-label="Agregar bebida al pedido">
                <div className="beverage-suggestion__heading">
                  <strong>¿Algo para tomar?</strong>
                  <span>Complementa {suggestedOrder.pedido.codigoTicket}. La bebida saldrá en un ticket separado.</span>
                </div>
                <div className="beverage-suggestion__items">
                  {beverages.slice(0, 2).map((product) => (
                    <button type="button" className="beverage-suggestion__item" key={product.idProducto} onClick={() => addBeverageToCart(product, 1, suggestedOrder.pedido.idPedido)}>
                      <img src={menuImageFor(product)} alt="" aria-hidden="true" onError={fallbackMenuImage} />
                      <span>{product.nombreProducto}</span>
                      <strong>{money(productPrice(product))}</strong>
                      <span className="beverage-suggestion__add">+ Agregar</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {cart.length > 0 && !cartHasMainDish && supplementOrder && (
              <div className="beverage-link-note" role="status">
                Ticket independiente vinculado a {supplementOrder.pedido.codigoTicket}; al confirmar se emitirá un comprobante separado.
              </div>
            )}

            {cartHasMainDish && beverages.length > 0 && (
              <section className="beverage-suggestion" aria-label="Agregar una bebida al carrito">
                <div className="beverage-suggestion__heading">
                  <strong>¿Algo para tomar?</strong>
                  <span>Añádela a este pedido sin personalizarla.</span>
                </div>
                <div className="beverage-suggestion__items">
                  {beverages.slice(0, 2).map((product) => (
                    <button type="button" className="beverage-suggestion__item" key={product.idProducto} onClick={() => addBeverageToCart(product)}>
                      <img src={menuImageFor(product)} alt="" aria-hidden="true" onError={fallbackMenuImage} />
                      <span>{product.nombreProducto}</span>
                      <strong>{money(productPrice(product))}</strong>
                      <span className="beverage-suggestion__add">+ Agregar</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {cart.length > 0 && (
              <>
                <div className="delivery-options">
                  <span className="section-kicker">¿CÓMO LO PREFIERES?</span>
                  <div className="delivery-choice">
                    {[["DELIVERY", "A domicilio"], ["PARA_LLEVAR", "Para llevar"], ["MESA", "En mesa"]].map(([value, label]) => (
                      <button key={value} className={`delivery-choice__item${deliveryType === value ? " is-selected" : ""}`} onClick={() => setDeliveryType(value)}>{label}</button>
                    ))}
                  </div>
                  <input className="reference-input" value={reference} onChange={(event) => setReference(event.target.value)} placeholder={deliveryType === "MESA" ? "Referencia o número de mesa" : "Dirección o referencia (opcional)"} maxLength={180} />
                  <label className="eco-toggle">
                    <input type="checkbox" checked={sinPlasticos} onChange={(event) => setSinPlasticos(event.target.checked)} />
                    <span className="eco-toggle__switch" />
                    <span><strong>Eco-Delivery</strong><small>Sin plásticos · sin_plasticos</small></span>
                    <span className="eco-toggle__leaf">✳</span>
                  </label>
                </div>
                <div className="order-total"><span>Total estimado</span><strong>{money(total)}</strong></div>
                <button className="button button--primary button--wide order-submit" onClick={() => void submitOrder()} disabled={placingOrder}>
                  {placingOrder ? "Confirmando..." : "Confirmar pedido"}<span aria-hidden="true">↗</span>
                </button>
                <p className="order-note">El pago se coordina al confirmar con el equipo de caja.</p>
              </>
            )}
          </section>

          <section className="history-card">
            <div className="history-card__title"><span className="section-kicker">TU ACTIVIDAD</span><button className="text-button" onClick={() => void refresh()}>Actualizar ↻</button></div>
            <h3>Pedidos recientes</h3>
            {history.length === 0 ? <p className="muted-copy">Todavía no tienes pedidos.</p> : (
              <div className="history-list">
                {history.slice(0, 4).map(({ pedido }) => (
                  <div className="history-item" key={pedido.idPedido}>
                    <div className="history-item__meta"><strong>{pedido.codigoTicket}</strong><span>{dateTime(pedido.fechaHora)}</span></div>
                    <div className="history-item__state"><StatusBadge status={pedido.estadoPedido} /><strong>{money(pedido.montoTotal)}</strong></div>
                  </div>
                ))}
              </div>
            )}
            {latestOrder && <div className="history-last">Último pedido <span>#{latestOrder.idPedido}</span></div>}
          </section>
        </aside>
      </div>

      {activeProduct && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) resetCustomization(); }}>
          <section className="customizer" role="dialog" aria-modal="true" aria-labelledby="customizer-title">
            <div className="customizer__topline"><span className="section-kicker">ARMA TU PLATO</span><button className="icon-button" onClick={resetCustomization} aria-label="Cerrar">×</button></div>
            <div className="customizer__heading"><div><h2 id="customizer-title">{activeProduct.nombreProducto}<span className="heading-period">.</span></h2><p>{activeProduct.descripcion}</p></div><strong>{money(productPrice(activeProduct))}</strong></div>
            <div className="step-progress">
              {CATEGORIAS_PASO.map((step, index) => <div key={step} className={`step-progress__item${index < stepIndex ? " is-done" : ""}${index === stepIndex ? " is-current" : ""}`}><span>{index < stepIndex ? "✓" : `0${index + 1}`}</span><small>{ETIQUETAS_PASO[step]}</small></div>)}
            </div>
            <form onSubmit={advanceStep}>
              <div className="customizer__step-heading"><div><span className="section-kicker">PASO 0{stepIndex + 1} DE 04</span><h3>Elige tu {ETIQUETAS_PASO[currentStep].toLowerCase()}</h3></div><span className="selection-hint">Puedes elegir varios</span></div>
              <div className="ingredient-list">
                {stepIngredients.length === 0 ? <p className="muted-copy">No hay opciones activas para este paso.</p> : stepIngredients.map((ingredient) => (
                  <label key={ingredient.idInsumo} className={`ingredient-option${stepSelection.includes(ingredient.idInsumo) ? " is-selected" : ""}`}>
                    <input type="checkbox" checked={stepSelection.includes(ingredient.idInsumo)} onChange={() => toggleIngredient(ingredient.idInsumo)} />
                    <span className="ingredient-option__check">{stepSelection.includes(ingredient.idInsumo) ? "✓" : ""}</span>
                    <span className="ingredient-option__name">{ingredient.nombre}{ingredient.origenRsu?.toLocaleLowerCase("es").includes("rsu") && <small> RSU LOCAL</small>}</span>
                    <span className={ingredient.esGratuito ? "ingredient-free" : "ingredient-price"}>{ingredient.esGratuito ? "Incluido" : `+ ${money(Number(ingredient.precioAdicional))}`}</span>
                  </label>
                ))}
              </div>
              <label className="field-label customizer__note-label" htmlFor="custom-note">¿Alguna indicación especial? <span>Opcional</span></label>
              <input id="custom-note" className={`reference-input${textBlocksFree ? " input-error" : ""}`} value={stepNote} maxLength={80} onChange={(event) => setStepNote(event.target.value)} placeholder="Escribe una nota para cocina" />
              {textBlocksFree && <p className="validation-copy">Selecciona ese insumo gratuito de la lista; no lo escribas en la nota.</p>}
              <div className="customizer__footer">
                <button type="button" className="button button--quiet" onClick={moveBackStep}>{stepIndex === 0 ? "Cancelar" : "← Atrás"}</button>
                {stepIndex === 0 && <div className="quantity-picker"><button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Quitar una unidad">−</button><strong>{quantity}</strong><button type="button" onClick={() => setQuantity((value) => value + 1)} aria-label="Añadir una unidad">+</button></div>}
                <button type="submit" className="button button--primary" disabled={textBlocksFree}>{stepIndex === CATEGORIAS_PASO.length - 1 ? "Añadir al pedido" : "Siguiente paso"}<span aria-hidden="true">↗</span></button>
              </div>
            </form>
          </section>
        </div>
      )}
      <Toast toast={toast} dismiss={() => setToast(null)} />
    </div>
  );
}
