import { Link, useNavigate } from "react-router-dom";
import { logout } from "../services/auth";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

export default function SiteHeader() {
  const nav = useNavigate();
  const { profile, isAdmin, refresh } = useAuth();

  async function onLogout() {
    await logout();
    refresh();
    nav("/");
  }

  return (
    <header className="qf-nav">
      <div className="container qf-nav__inner">
        <div className="qf-nav__brand" onClick={()=>nav("/")} style={{cursor:"pointer"}}>
          <div className="logo-dot">SA</div>
          <span>Solucion.ar</span>
        </div>
        <nav className="qf-nav__links">
          <Link to="/">Inicio</Link>
          <Link to="/services">Servicios</Link>
          {profile && <Link to="/my-bookings">Mis reservas</Link>}
          {isAdmin && <Link to="/admin">Admin</Link>}
        </nav>
        <div className="qf-nav__cta">
          {!profile ? (
            <>
              <Link className="btn btn--ghost" to="/register">Crear cuenta</Link>
              <Link className="btn btn--primary" to="/login">Iniciar sesión</Link>
            </>
          ) : (
            <>
              <NotificationBell />
              <Link className="btn btn--ghost" to="/account">Mi cuenta</Link>
              <button className="btn btn--primary" onClick={onLogout}>Salir</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
