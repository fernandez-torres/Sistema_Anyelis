export type RolNombre = "CLIENTE" | "COCINA" | "CAJA" | "ADMIN";

export interface Sesion {
  idUsuario: number;
  nombre: string;
  correo: string;
  rol: RolNombre;
  token: string;
}

export interface Producto {
  idProducto: number;
  nombreProducto: string;
  descripcion: string;
  precio: number;
  categoria: string;
  disponible: boolean;
  esZeroWaste: boolean;
  descuentoPorcentaje: number;
  stockZeroWaste: number;
}

export interface Insumo {
  idInsumo: number;
  nombre: string;
  categoriaPaso: string;
  precioAdicional: number;
  stockActual: number;
  esGratuito: boolean;
  origenRsu: string | null;
  activo: boolean;
}

export interface MenuResponse {
  productos: Producto[];
  insumos: Insumo[];
}

export interface PasoPedido {
  categoriaPaso: string;
  idInsumos: number[];
  textoLibre: string;
}

export interface LineaPedido {
  idProducto: number;
  cantidad: number;
  pasos: PasoPedido[];
}

export interface Pedido {
  idPedido: number;
  codigoTicket: string;
  idUsuario: number;
  fechaHora: string;
  tipoEntrega: "DELIVERY" | "PARA_LLEVAR" | "MESA";
  referenciaEntrega: string | null;
  montoTotal: number;
  estadoPedido: string;
  sinPlasticos: boolean;
  inicioPreparacion: string | null;
  finPreparacion: string | null;
  alertaCritica810Min: boolean;
}

export interface DetallePedido {
  idDetalle: number;
  idPedido: number;
  idProducto: number;
  cantidad: number;
  subtotal: number;
  personalizacionJson: { pasos?: PasoPedido[]; [key: string]: unknown };
}

export interface PedidoResponse {
  pedido: Pedido;
  detalles: DetallePedido[];
}

export interface ComprobantePago {
  idComprobante: number;
  idPedido: number;
  numeroComprobante: string;
  metodoPago: string;
  estadoPago: string;
  montoPagado: number;
  fechaEmision: string;
}

export const CATEGORIAS_PASO = ["BASE", "PROTEINA", "SALSA", "TOPPING"] as const;
export const ETIQUETAS_PASO: Record<(typeof CATEGORIAS_PASO)[number], string> = {
  BASE: "Base",
  PROTEINA: "Proteínas",
  SALSA: "Salsas",
  TOPPING: "Toppings",
};

export const ESTADOS_PEDIDO = [
  "REGISTRADO",
  "POR_PREPARAR",
  "EN_PREPARACION",
  "LISTO_PARA_ENTREGA",
  "EN_CAMINO",
  "ENTREGADO",
  "CANCELADO",
] as const;

export const ETIQUETAS_ESTADO: Record<string, string> = {
  REGISTRADO: "Registrado",
  POR_PREPARAR: "Por preparar",
  EN_PREPARACION: "En preparación",
  LISTO_PARA_ENTREGA: "Listo para entrega",
  EN_CAMINO: "En camino",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};
