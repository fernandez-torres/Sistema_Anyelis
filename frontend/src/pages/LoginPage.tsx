import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import logo from "../assets/images/logo.png";
import { ApiError } from "../services/api";
import { ThemeToggle } from "../theme/ThemeContext";

const destinations = {
  CLIENTE: "/cliente",
  COCINA: "/cocina",
  CAJA: "/caja",
  ADMIN: "/admin",
} as const;

export function LoginPage() {
  const { session, login } = useAuth();
  const navigate = useNavigate();
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to={destinations[session.rol]} replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const authenticated = await login(correo.trim(), password);
      navigate(destinations[authenticated.rol], { replace: true });
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : reason instanceof Error ? reason.message : "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-art" aria-label="Angely's, sabor con propósito">
        <div className="login-art__top">
          <img className="brand-logo brand-logo--login" src={logo} alt="Angely's" />
          <span className="login-art__caption">SABOR CON PROPÓSITO</span>
        </div>
        <div className="login-art__center">
          <span className="eyebrow eyebrow--light"><span className="eyebrow__line" /> RESTAURANTE · SALCHIPAPERÍA</span>
          <h1>Lo bueno<br />se <em>comparte.</em></h1>
          <p>Un menú hecho para disfrutar.<br />Un servicio pensado para cuidar.</p>
        </div>
        <div className="login-art__bottom">
          <div className="login-art__signature"><span>01</span><span>AH SAN CAMILO</span></div>
          <div className="login-art__ornament" aria-hidden="true">A</div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-panel__header">
          <div className="login-panel__brand"><img className="brand-logo brand-logo--login-panel" src={logo} alt="" /><span>SALCHIPAPERÍA ANGELY'S</span></div>
          <ThemeToggle />
        </div>
        <div className="login-form-wrap">
          <span className="eyebrow"><span className="eyebrow__line" /> ACCESO AL SISTEMA</span>
          <h2>Qué gusto<br />tenerte <em>de vuelta.</em></h2>
          <p className="login-panel__intro">Ingresa con tu cuenta para continuar.</p>
          <form onSubmit={submit} className="login-form">
            <label className="field-label" htmlFor="correo">Correo electrónico</label>
            <input id="correo" name="correo" type="email" autoComplete="username" placeholder="tu@angelys.com" value={correo} onChange={(event) => setCorreo(event.target.value)} required />
            <div className="field-label-row"><label className="field-label" htmlFor="password">Contraseña</label></div>
            <input id="password" name="password" type="password" autoComplete="current-password" placeholder="Tu contraseña" value={password} onChange={(event) => setPassword(event.target.value)} required />
            {error && <div className="form-error" role="alert">{error}</div>}
            <button type="submit" className="button button--primary button--wide" disabled={busy}>
              {busy ? "Verificando..." : "Entrar a mi espacio"}<span aria-hidden="true">↗</span>
            </button>
          </form>
          <div className="login-panel__secure"><span className="secure-icon">⌑</span> Acceso protegido para cada equipo</div>
        </div>
        <span className="login-panel__footer">ANGELY'S · SISTEMA DE PEDIDOS Y OPERACIONES</span>
      </section>
    </main>
  );
}
