import LineChart from "./LineChart";
import { percent } from "../utils/format";

export type ProviderInsightsData = {
  rates?: { completion: number; cancellation: number };
  by_service?: { service_id: number; title: string; reservations: number; revenue: number; favorites: number; saved_not_booked: number }[];
  by_month?: { month: string; reservations: number; revenue: number }[];
};

const money = (n: number) => n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

// Indicadores del proveedor: por mes y por servicio. Los favoritos son solo una cuenta, nunca quién.
export default function ProviderInsights({ data }: { data: ProviderInsightsData | null }) {
  if (!data) return null;
  const months = data.by_month ?? [];
  const services = data.by_service ?? [];
  return (
    <div className="provider-insights" data-testid="provider-insights">
      <div className="provider-dashboard__split">
        <div className="provider-dashboard__card">
          <h3 className="h3">Cumplimiento</h3>
          <p style={{ fontSize: 32, fontWeight: 700, margin: "12px 0" }}>{percent(data.rates?.completion ?? 0)}</p>
          <p className="muted-small">de tus reservas terminaron completadas.</p>
        </div>
        <div className="provider-dashboard__card">
          <h3 className="h3">Cancelación</h3>
          <p style={{ fontSize: 32, fontWeight: 700, margin: "12px 0" }}>{percent(data.rates?.cancellation ?? 0)}</p>
          <p className="muted-small">de tus reservas se cancelaron (cliente o proveedor).</p>
        </div>
      </div>
      <div className="provider-dashboard__card" style={{ marginTop: 16 }}>
        <div>
          <h3 className="h3">Ingresos por mes</h3>
          {months.length === 0 ? <p className="muted">Todavía no hay datos.</p> : (
            <LineChart label="Ingresos por mes" format={money} items={months.map((m) => ({ label: m.month, count: m.revenue }))} />
          )}
        </div>
        <div style={{ marginTop: 16 }}>
          <h3 className="h3">Reservas por mes</h3>
          {months.length === 0 ? <p className="muted">Todavía no hay datos.</p> : (
            <LineChart label="Reservas por mes" items={months.map((m) => ({ label: m.month, count: m.reservations }))} />
          )}
        </div>
      </div>
      <div className="provider-dashboard__card" style={{ marginTop: 16 }}>
        <h3 className="h3">Rendimiento por servicio</h3>
        <p className="muted-small">Solo servicios activos: los totales de arriba incluyen también los desactivados.</p>
        {services.length === 0 ? <p className="muted">Todavía no tenés servicios activos.</p> : (
          <div className="services-table-wrapper">
            <table className="services-table">
              <thead>
                <tr><th>Servicio</th><th>Reservas</th><th>Ingresos</th><th>Favoritos</th><th>Guardado sin reservar</th><th></th></tr>
              </thead>
              <tbody>
                {services.map((s) => (
                  <tr key={s.service_id}>
                    <td>{s.title}</td>
                    <td>{s.reservations}</td>
                    <td>{money(s.revenue)}</td>
                    <td>{s.favorites}</td>
                    <td>{s.saved_not_booked}</td>
                    <td className="muted-small">
                      {s.favorites > 0 && s.reservations === 0 ? "Lo guardan pero nadie lo reservó: revisá el precio o la descripción." : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
