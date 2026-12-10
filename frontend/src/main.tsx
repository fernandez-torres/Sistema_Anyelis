import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { WorkspaceLayout } from "./components/WorkspaceLayout";
import { LoginPage } from "./pages/LoginPage";
import { ClientPage } from "./pages/ClientPage";
import { KdsPage } from "./pages/KdsPage";
import { CashierPage } from "./pages/CashierPage";
import { AdminPage } from "./pages/AdminPage";
import { useAuth } from "./auth/AuthContext";
import { ThemeProvider } from "./theme/ThemeContext";
import { FavoritesProvider } from "./auth/FavoritesContext";
import "./styles.css";

function HomeRedirect() {
  const { session } = useAuth();
  return <Navigate to={session ? `/${session.rol.toLowerCase()}` : "/login"} replace />;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <FavoritesProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<WorkspaceLayout />}>
                <Route element={<ProtectedRoute roles={["CLIENTE"]} />}>
                  <Route path="/cliente" element={<ClientPage />} />
                </Route>
                <Route element={<ProtectedRoute roles={["COCINA", "ADMIN"]} />}>
                  <Route path="/cocina" element={<KdsPage />} />
                </Route>
                <Route element={<ProtectedRoute roles={["CAJA", "ADMIN"]} />}>
                  <Route path="/caja" element={<CashierPage />} />
                </Route>
                <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
                  <Route path="/admin" element={<AdminPage />} />
                </Route>
              </Route>
              <Route path="*" element={<HomeRedirect />} />
            </Routes>
          </BrowserRouter>
        </FavoritesProvider>
      </AuthProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
