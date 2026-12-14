import { useEffect, useState } from "react";
import AdminTabs from "../../components/AdminTabs";
import { getReportSummary, type CountItem, type ReportSummary } from "../../services/reports";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled_by_client: "Cancelada por el cliente",
  cancelled_by_provider: "Cancelada por el proveedor",
};

const money = (n: number) => n.toLocaleString("es-AR", { style: "currency", currency: "ARS" });

// Gráfico de barras simple en SVG (sin dependencias).
function BarChart({ items, label }: { items: CountItem[]; label: string }) {
  const W = 560, H = 220, PAD = 32;
  const max = Math.max(1, ...items.map((i) => i.count));
  const slot = (W - PAD * 2) / Math.max(1, items.length);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: W }}>
      <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="#cbd5e1" />
      {items.map((it, i) => {
        const h = ((H - PAD * 2) * it.count) / max;
        const x = PAD + i * slot + slot * 0.2;
        return (
          <g key={it.label}>
            <rect x={x} y={H - PAD - h} width={slot * 0.6} height={h} rx={3} fill="#2563eb" />
            <text x={x + slot * 0.3} y={H - PAD - h - 6} textAnchor="middle" fontSize="12" fill="#0f172a">{it.count}</text>
            <text x={x + slot * 0.3} y={H - PAD + 16} textAnchor="middle" fontSize="11" fill="#475569">{it.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function AdminReports() {
  const [data, setData] = useState<ReportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getReportSummary().then(setData).catch((e: Error) => setError(e.message));
  }, []);

  return (
    <section className="section" style={{ padding: "64px 0" }}>
      <div className="container">
        <AdminTabs active="/admin/reports" />
        {error && <div className="alert alert--error">{error}</div>}
        {!data && !error && <p className="muted">Cargando…</p>}
        {data && (
          <>
            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Reportes</h2>
              <div style={{ display: "flex", gap: 32, flexWrap: "wrap", marginTop: 12 }}>
                <div><strong>{data.total_users}</strong><div className="muted-small">Usuarios</div></div>
                <div><strong>{data.total_services}</strong><div className="muted-small">Servicios</div></div>
                <div><strong>{data.total_reservations}</strong><div className="muted-small">Reservas</div></div>
                <div><strong>{money(data.total_commission)}</strong><div className="muted-small">Comisiones cobradas</div></div>
              </div>
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Reservas por mes</h2>
              {data.by_month.length === 0 ? (
                <p className="muted">Todavía no hay reservas.</p>
              ) : (
                <BarChart label="Reservas por mes" items={data.by_month.map((m) => ({ label: m.month, count: m.reservations }))} />
              )}
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Reservas por estado</h2>
              <BarChart
                label="Reservas por estado"
                items={data.reservations_by_status.map((s) => ({ label: STATUS_LABELS[s.label] ?? s.label, count: s.count }))}
              />
            </div>

            <div className="card">
              <h2 className="h2">Servicios más reservados</h2>
              <div className="services-table-wrapper">
                <table className="services-table">
                  <thead><tr><th>Servicio</th><th>Reservas</th></tr></thead>
                  <tbody>
                    {data.top_services.map((t) => (<tr key={t.label}><td>{t.label}</td><td>{t.count}</td></tr>))}
                    {data.top_services.length === 0 && <tr><td colSpan={2} className="muted">Sin datos.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
