import { useEffect } from "react";

export interface ToastMessage {
  id: number;
  text: string;
  kind: "success" | "error" | "info";
}

export function Toast({
  toast,
  dismiss,
}: {
  toast: ToastMessage | null;
  dismiss: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(dismiss, 4200);
    return () => window.clearTimeout(timer);
  }, [toast, dismiss]);

  if (!toast) return null;
  return (
    <div className={`toast toast--${toast.kind}`} role="status">
      <span className="toast__dot" />
      <span>{toast.text}</span>
      <button className="toast__close" onClick={dismiss} aria-label="Cerrar aviso">×</button>
    </div>
  );
}
