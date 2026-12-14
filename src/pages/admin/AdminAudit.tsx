import { useCallback, useEffect, useState } from "react";
import AdminTabs from "../../components/AdminTabs";
import { listAudit, type AuditEntry } from "../../services/audit";

// Valores de un registro como "campo: valor" para la tabla.
function showValues(v: Record<string, unknown> | null) {
  if (!v) return "—";
  return Object.entries(v).map(([k, x]) => `${k}: ${x === null ? "—" : String(x)}`).join(", ");
}

export default function AdminAudit() {
  const [rows, setRows] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState("");
  const [email, setEmail] = useState("");
  const [entity, setEntity] = useState("");
  const [entityId, setEntityId] = useState("");

  const load = useCallback(async (a: string, u: string, e = "", id = "") => {
    setLoading(true);
    setError(null);
    try {
      setRows(await listAudit({ action: a.trim() || undefined, user_email: u.trim() || undefined, entity: e || undefined, entity_id: Number(id) || undefined, limit: 200 }));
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
          <p className="muted">Inicios y cierres de sesión, cambios de contraseña, operaciones de administración y la trazabilidad completa de servicios, reservas, usuarios y categorías, con los valores anteriores y nuevos. Se muestran los últimos 200 eventos.</p>
          <form
            onSubmit={(e) => { e.preventDefault(); load(action, email, entity, entityId); }}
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
            <div>
              <label className="label">Elemento</label>
              <select value={entity} onChange={(e) => setEntity(e.target.value)}>
                <option value="">Todos</option>
                <option value="servicio">Servicio</option>
                <option value="reserva">Reserva</option>
                <option value="usuario">Usuario</option>
                <option value="categoria">Categoría</option>
              </select>
            </div>
            <div>
              <label className="label">N.°</label>
              <input type="number" min={1} style={{ width: 80 }} value={entityId} onChange={(e) => setEntityId(e.target.value)} />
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
                  <tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Elemento</th><th>Antes</th><th>Después</th></tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      {/* el backend guarda UTC sin zona: se agrega Z para mostrar en hora local */}
                      <td>{new Date(r.created_at + "Z").toLocaleString()}</td>
                      <td>{r.user_email ?? "—"}</td>
                      <td>{r.action}</td>
                      <td>{r.entity ? `${r.entity} #${r.entity_id}` : (r.detail ?? "—")}</td>
                      <td>{showValues(r.old_value)}</td>
                      <td>{showValues(r.new_value)}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan={6} className="muted">Sin eventos.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
