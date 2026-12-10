import type {
  ComprobantePago,
  Insumo,
  MenuResponse,
  Pedido,
  PedidoResponse,
  Producto,
  Sesion,
} from "../types";

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
export const STOMP_URL = import.meta.env.VITE_STOMP_URL ?? "ws://localhost:8080/ws";
const SESSION_KEY = "angelys.session";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function readSession(): Sesion | null {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Sesion;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function saveSession(session: Sesion | null): void {
  if (!session) {
    sessionStorage.removeItem(SESSION_KEY);
    return;
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function apiRequest<T>(
  path: string,
  session: Sesion | null,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (session?.token) headers.set("Authorization", `Bearer ${session.token}`);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(`No se pudo conectar con el backend en ${API_URL}.`, 0);
  }

  if (!response.ok) {
    const body = await response.text();
    let message = `La solicitud falló (${response.status}).`;
    if (body) {
      try {
        const parsed = JSON.parse(body) as { message?: string; error?: string };
        message = parsed.message ?? parsed.error ?? body;
      } catch {
        message = body;
      }
    }
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function getMenu(session: Sesion | null): Promise<MenuResponse> {
  return apiRequest<MenuResponse>("/api/menu", session);
}

export function getPedidosCliente(session: Sesion): Promise<PedidoResponse[]> {
  return apiRequest<PedidoResponse[]>("/api/pedidos", session);
}

export function getPedidosKds(session: Sesion): Promise<PedidoResponse[]> {
  return apiRequest<PedidoResponse[]>("/api/cocina/pedidos", session);
}

export function getPedidosPendientesCobro(session: Sesion): Promise<Pedido[]> {
  return apiRequest<Pedido[]>("/api/caja/pedidos/pendientes-cobro", session);
}

export function cambiarEstadoPedido(
  session: Sesion,
  idPedido: number,
  estadoPedido: string,
): Promise<PedidoResponse> {
  return apiRequest<PedidoResponse>(`/api/cocina/pedidos/${idPedido}/estado`, session, {
    method: "PATCH",
    body: JSON.stringify({ estadoPedido }),
  });
}

export function emitirComprobante(
  session: Sesion,
  idPedido: number,
  metodoPago: string,
  estadoPago: string,
): Promise<ComprobantePago> {
  const query = new URLSearchParams({ metodoPago, estadoPago });
  return apiRequest<ComprobantePago>(
    `/api/caja/pedidos/${idPedido}/comprobante?${query.toString()}`,
    session,
    { method: "POST" },
  );
}

export function getOfertasZeroWaste(session: Sesion): Promise<Producto[]> {
  return apiRequest<Producto[]>("/api/admin/zero-waste", session);
}

export function configurarOferta(
  session: Sesion,
  idProducto: number,
  descuentoPorcentaje: number,
  stockZeroWaste: number,
): Promise<Producto> {
  return apiRequest<Producto>(`/api/admin/zero-waste/${idProducto}`, session, {
    method: "POST",
    body: JSON.stringify({ descuentoPorcentaje, stockZeroWaste }),
  });
}

export type { Insumo };
