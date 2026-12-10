import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/images/logo.png";
import { useAuth } from "../auth/AuthContext";
import { useFavorites } from "../auth/FavoritesContext";
import { Icon, type IconName } from "./Icon";
import { ThemeToggle } from "../theme/ThemeContext";

const roleTitles = {
  CLIENTE: "Tu experiencia",
  COCINA: "Estación de cocina",
  CAJA: "Gestión de caja",
  ADMIN: "Centro de operaciones",
} as const;

const navigation = {
  CLIENTE: [{ to: "/cliente", label: "Menú y pedidos", icon: "customize" }],
  COCINA: [{ to: "/cocina", label: "Tablero KDS", icon: "kds" }],
  CAJA: [{ to: "/caja", label: "Comprobantes", icon: "receipt" }],
  ADMIN: [
    { to: "/admin", label: "Menú y sostenibilidad", icon: "settings" },
    { to: "/cocina", label: "Tablero KDS", icon: "kds" },
    { to: "/caja", label: "Comprobantes", icon: "receipt" },
  ],
} as const;

const clientNavigation: Array<{
  to: string;
  label: string;
  icon: IconName;
  favorite?: boolean;
}> = [
  { to: "/cliente?categoria=Pollo%20Broaster", label: "Pollo Broaster", icon: "broaster" },
  { to: "/cliente?categoria=Mostritos", label: "Mostrito", icon: "mostrito" },
  { to: "/cliente?categoria=Salchipapas", label: "Salchipapas", icon: "salchipapa" },
  { to: "/cliente#menu", label: "Arma tu pedido", icon: "customize" },
  { to: "/cliente#zero-waste", label: "Zero Waste", icon: "leaf" },
  { to: "/cliente?favoritos=1", label: "Favoritos", icon: "heart", favorite: true },
];

export function WorkspaceLayout() {
  const { session, logout } = useAuth();
  const { favoriteCount } = useFavorites();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const favoritesView = location.pathname === "/cliente"
    && new URLSearchParams(location.search).get("favoritos") === "1";

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileMenuOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileMenuOpen]);

  if (!session) return null;

  const navItems = navigation[session.rol];

  function signOut() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-main">
          <div className="header-identity">
            <Link to={`/${session.rol.toLowerCase()}`} className="brand-lockup" aria-label="Angely's inicio">
              <img className="brand-logo" src={logo} alt="" />
              <span className="brand-name">SALCHIPAPERÍA ANGELY'S<span>POLLO BROASTER · SALCHIPAPAS · MENÚ DIGITAL</span></span>
            </Link>
            <div className="header-location">
              <div className="header-location__item"><Icon className="header-location__icon" name="pin" /><span><strong>AH SAN CAMILO MZ A4 LT 21</strong><small></small></span></div>
              <span className="header-location__divider" />
              <div className="header-location__item"><Icon className="header-location__icon" name="clock" /><span><strong>PEDIDOS ANTICIPADOS</strong><small>Restaurante · Salchipapería</small></span></div>
            </div>
          </div>
          <div className="header-actions">
            <span className="open-badge"><span className="open-badge__dot" /><span>¡YA ESTAMOS<br />ATENDIENDO!</span></span>
            <ThemeToggle />
            <button className="profile-button" onClick={signOut} aria-label={`Cerrar sesión de ${session.nombre}`}>
              <span className="avatar"><Icon name="user" size={18} /></span>
              <span className="profile-button__name">{session.nombre}<span>{session.rol}</span></span>
              <Icon className="profile-button__exit" name="logout" size={16} />
            </button>
          </div>
        </div>

        <div className="header-navigation">
          <button
            type="button"
            className="mobile-nav-toggle"
            aria-expanded={mobileMenuOpen}
            aria-controls="secondary-navigation"
            aria-label={mobileMenuOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            <Icon name="menu" size={20} />
            <span>{mobileMenuOpen ? "Cerrar menú" : "Menú"}</span>
          </button>
          <nav
            id="secondary-navigation"
            className={`secondary-nav${mobileMenuOpen ? " secondary-nav--open" : ""}`}
            aria-label="Accesos rápidos"
          >
            {session.rol === "CLIENTE" ? (
              clientNavigation.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`secondary-nav__link${item.favorite && favoritesView ? " is-active" : ""}`}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={item.favorite && favoritesView ? "page" : undefined}
                  aria-label={item.favorite ? `Favoritos, ${favoriteCount} productos` : undefined}
                >
                  <span className="secondary-nav__icon"><Icon name={item.icon} size={17} /></span>
                  <span>{item.label}</span>
                  {item.favorite && <span className="favorite-count">{favoriteCount}</span>}
                </Link>
              ))
            ) : (
              <>
                <span className="secondary-nav__role">{roleTitles[session.rol]}</span>
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    className={({ isActive }) => `secondary-nav__link${isActive ? " is-active" : ""}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <span className="secondary-nav__icon"><Icon name={item.icon} size={17} /></span>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="main-area">
        <Outlet />
        <footer className="app-footer"><span>SALCHIPAPERÍA ANGELY'S · AH SAN CAMILO</span><span>El sabor de compartir.</span></footer>
      </main>
    </div>
  );
}
