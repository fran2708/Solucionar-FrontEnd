import { useCallback, useEffect, useState } from "react";
import AdminTabs from "../../components/AdminTabs";
import { listAudit, type AuditEntry } from "../../services/audit";

export default function AdminAudit() {
  const [rows, setRows] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState("");
  const [email, setEmail] = useState("");

  const load = useCallback(async (a: string, u: string) => {
    setLoading(true);
    setError(null);
    try {
      setRows(await listAudit({ action: a.trim() || undefined, user_email: u.trim() || undefined, limit: 200 }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load("", ""); }, [load]);

  return (
    <section className="section" style={{ padding: "64px 0" }}>
      <div className="container">
        <AdminTabs active="/admin/audit" />
        <div className="card">
          <h2 className="h2">Auditoría</h2>
          <p className="muted">Inicios y cierres de sesión, cambios de contraseña, reservas y operaciones de administración. Se muestran los últimos 200 eventos.</p>
          <form
            onSubmit={(e) => { e.preventDefault(); load(action, email); }}
            className="form-row"
            style={{ display: "flex", gap: 8, marginTop: 12, alignItems: "flex-end" }}
          >
            <div style={{ flex: 1 }}>
              <label className="label">Acción (exacta)</label>
              <input value={action} onChange={(e) => setAction(e.target.value)} placeholder="auth.login" />
            </div>
            <div style={{ flex: 1 }}>
              <label className="label">Email contiene</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button className="btn btn--primary">Filtrar</button>
          </form>
          {error && <div className="alert alert--error" style={{ marginTop: 12 }}>{error}</div>}
          {loading ? (
            <p className="muted">Cargando…</p>
          ) : (
            <div className="services-table-wrapper" style={{ marginTop: 16 }}>
              <table className="services-table">
                <thead>
                  <tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      {/* el backend guarda UTC sin zona: se agrega Z para mostrar en hora local */}
                      <td>{new Date(r.created_at + "Z").toLocaleString()}</td>
                      <td>{r.user_email ?? "—"}</td>
                      <td>{r.action}</td>
                      <td>{r.detail ?? "—"}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan={4} className="muted">Sin eventos.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
