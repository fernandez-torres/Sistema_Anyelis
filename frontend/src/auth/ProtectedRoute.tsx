import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";
import type { RolNombre } from "../types";

export function ProtectedRoute({ roles }: { roles: RolNombre[] }) {
  const { session } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  if (!roles.includes(session.rol)) return <Navigate to={`/${session.rol.toLowerCase()}`} replace />;
  return <Outlet />;
}
