import { useEffect, useState } from "react";
import AdminTabs from "../../components/AdminTabs";
import { percent } from "../../utils/format";
import BarChart from "../../components/BarChart";
import LineChart from "../../components/LineChart";
import { getReportSummary, type ReportSummary } from "../../services/reports";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled_by_client: "Canc. cliente",
  cancelled_by_provider: "Canc. proveedor",
};

const money = (n: number) => n.toLocaleString("es-AR", { style: "currency", currency: "ARS" });
const moneyShort = (n: number) =>
  n >= 1_000_000 ? `$ ${(n / 1_000_000).toFixed(1).replace(".", ",")} M` : n >= 1_000 ? `$ ${(n / 1_000).toFixed(1).replace(".", ",")} mil` : `$ ${Math.round(n)}`;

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
                <div><strong>{money(data.total_commission)}</strong><div className="muted-small">Comisiones cobradas (pagos liberados)</div></div>
              </div>
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Reservas y comisiones por mes</h2>
              {data.by_month.length === 0 ? (
                <p className="muted">Todavía no hay reservas.</p>
              ) : (
                <LineChart
                  label="Reservas y comisiones por mes"
                  name="Reservas"
                  items={data.by_month.map((m) => ({ label: m.month, count: m.reservations }))}
                  extra={{ name: "Comisiones", format: moneyShort, items: data.by_month.map((m) => ({ label: m.month, count: m.commission })) }}
                />
              )}
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Reservas por estado</h2>
              <BarChart
                label="Reservas por estado"
                items={data.reservations_by_status.map((s) => ({ label: STATUS_LABELS[s.label] ?? s.label, count: s.count }))}
              />
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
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

            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Salud de las reservas y los pagos</h2>
              <div style={{ display: "flex", gap: 32, flexWrap: "wrap", margin: "12px 0" }}>
                <div><strong>{percent(data.completion_rate)}</strong><div className="muted-small">Reservas completadas</div></div>
                <div><strong>{percent(data.cancellation_rate)}</strong><div className="muted-small">Reservas canceladas</div></div>
                <div><strong>{percent(data.payment_conversion)}</strong><div className="muted-small">Pagos iniciados que se cobraron</div></div>
              </div>
              <BarChart label="Pagos por situación" items={data.payments_by_bucket} />
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Categorías con más reservas</h2>
              <div className="services-table-wrapper">
                <table className="services-table">
                  <thead><tr><th>Categoría</th><th>Reservas</th><th>Cobrado (incluye retenido)</th></tr></thead>
                  <tbody>
                    {data.top_categories.map((c) => (<tr key={c.label}><td>{c.label}</td><td>{c.reservations}</td><td>{money(c.revenue)}</td></tr>))}
                    {data.top_categories.length === 0 && <tr><td colSpan={3} className="muted">Sin datos.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Usuarios nuevos por mes</h2>
              {data.new_users_by_month.length === 0 ? <p className="muted">Sin datos.</p> : (
                <LineChart label="Usuarios nuevos por mes" items={data.new_users_by_month.map((m) => ({ label: m.month, count: m.count }))} />
              )}
              <h2 className="h2" style={{ marginTop: 16 }}>Proveedores nuevos por mes</h2>
              <p className="muted-small">Se cuenta el mes del primer servicio publicado.</p>
              {data.new_providers_by_month.length === 0 ? <p className="muted">Sin datos.</p> : (
                <LineChart label="Proveedores nuevos por mes" items={data.new_providers_by_month.map((m) => ({ label: m.month, count: m.count }))} />
              )}
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Servicios activos sin reservas: {data.unbooked_services_total}</h2>
              <p className="muted-small">Se muestran los 10 con más favoritos.</p>
              <div className="services-table-wrapper">
                <table className="services-table">
                  <thead><tr><th>Servicio</th><th>Favoritos</th></tr></thead>
                  <tbody>
                    {data.unbooked_services.map((s) => (<tr key={s.label}><td>{s.label}</td><td>{s.count}</td></tr>))}
                    {data.unbooked_services.length === 0 && <tr><td colSpan={2} className="muted">Todos los servicios tienen reservas.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Guardados pero nunca reservados: {data.saved_never_booked_total}</h2>
              <p className="muted-small">Favoritos de servicios activos donde esa persona nunca reservó. Es solo una cuenta, no se muestra quién.</p>
              <div className="services-table-wrapper">
                <table className="services-table">
                  <thead><tr><th>Servicio</th><th>Favoritos sin reserva</th></tr></thead>
                  <tbody>
                    {data.saved_never_booked_by_service.map((s) => (<tr key={s.label}><td>{s.label}</td><td>{s.count}</td></tr>))}
                    {data.saved_never_booked_by_service.length === 0 && <tr><td colSpan={2} className="muted">Sin datos.</td></tr>}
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
