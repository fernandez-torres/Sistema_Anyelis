import { Client, type IMessage, type StompSubscription } from "@stomp/stompjs";
import { STOMP_URL } from "./api";

export interface LiveConnection {
  client: Client;
  isConnected: boolean;
  subscribe: (destination: string, callback: (message: IMessage) => void) => StompSubscription | null;
}

export function createStompClient(token: string, onConnect: () => void, onError: (message: string) => void): Client {
  const client = new Client({
    brokerURL: STOMP_URL,
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 4000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect,
    onStompError: (frame) => onError(frame.headers.message || "Falló la conexión de eventos en tiempo real."),
    onWebSocketError: () => onError("No se pudo conectar al WebSocket del backend."),
  });
  client.activate();
  return client;
}
