import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiRequest, readSession, saveSession } from "../services/api";
import type { RolNombre, Sesion } from "../types";

interface LoginResponse extends Sesion {}

interface AuthContextValue {
  session: Sesion | null;
  login: (correo: string, password: string) => Promise<Sesion>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Sesion | null>(() => readSession());

  const login = useCallback(async (correo: string, password: string) => {
    const response = await apiRequest<LoginResponse>("/api/auth/login", null, {
      method: "POST",
      body: JSON.stringify({ correo, password }),
    });
    const validRoles: RolNombre[] = ["CLIENTE", "COCINA", "CAJA", "ADMIN"];
    if (!validRoles.includes(response.rol)) {
      throw new Error("El backend devolvió un rol no reconocido.");
    }
    saveSession(response);
    setSession(response);
    return response;
  }, []);

  const logout = useCallback(() => {
    saveSession(null);
    setSession(null);
  }, []);

  const value = useMemo(() => ({ session, login, logout }), [session, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return value;
}
