import { ETIQUETAS_ESTADO } from "../types";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`status-badge status-badge--${status.toLowerCase()}`}>
      <span className="status-badge__dot" />
      {ETIQUETAS_ESTADO[status] ?? status}
    </span>
  );
}
