import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminOnly() {
  const { profile, loading, isAdmin } = useAuth();

  if (loading) return <div className="container"><p>Cargando…</p></div>;
  if (!profile || !isAdmin) return <Navigate to="/" replace />;

  return <Outlet />;
}
