import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  getService,
  listMyBookings,
  listProviderReservations,
  type Reservation,
  type Service,
} from "../services/services";
import { cancelPayment, listMyPayments, type Payment } from "../services/payments";
import { getMyProfile, type UserProfile } from "../services/user";
import ReservationList from "../components/ReservationList";

export default function MyBookings() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [clientReservations, setClientReservations] = useState<Reservation[]>([]);
  const [providerReservations, setProviderReservations] = useState<Reservation[]>([]);
  // Payments started but never finished: the reservation only exists once the payment completes.
  const [pendingPayments, setPendingPayments] = useState<Payment[]>([]);
  const [discarding, setDiscarding] = useState<number | null>(null);
  const [servicesCache, setServicesCache] = useState<Record<number, Service>>({});
  const servicesCacheRef = useRef<Record<number, Service>>({});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    servicesCacheRef.current = servicesCache;
  }, [servicesCache]);

  const hydrateServices = useCallback(async (reservations: { service_id: number }[]) => {
    const cache = servicesCacheRef.current;
    const missing = Array.from(
      new Set(reservations.map((r) => r.service_id).filter((id) => !(id in cache))),
    );
    if (!missing.length) return;
    const entries = await Promise.all(
      missing.map(async (id) => {
        const svc = await getService(id);
        return [id, svc] as const;
      }),
    );
    setServicesCache((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const fetchedProfile = await getMyProfile().catch(() => null);
        if (!active) return;
        setProfile(fetchedProfile);
        const clientList = await listMyBookings();
        const unfinished = (await listMyPayments().catch(() => [] as Payment[])).filter(
          (p) => (p.status === "initialized" || p.status === "pending") && !p.reservation_id && p.service_id,
        );
        let providerList: Reservation[] = [];
        if (fetchedProfile?.role === "PROVIDER") {
          providerList = await listProviderReservations();
        }
        if (!active) return;
        setClientReservations(clientList);
        setProviderReservations(providerList);
        setPendingPayments(unfinished);
        await hydrateServices([
          ...clientList,
          ...providerList,
          ...unfinished.map((p) => ({ service_id: p.service_id as number })),
        ]);
      } catch (error) {
        if (active) setErr((error as Error).message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrateServices]);

  const isProvider = profile?.role === "PROVIDER";

  async function discardPayment(id: number) {
    try {
      setDiscarding(id);
      setErr(null);
      await cancelPayment(id);
      setPendingPayments((prev) => prev.filter((p) => p.id !== id));
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setDiscarding(null);
    }
  }

  return (
    <section className="section">
      <div className="container">
        <h1 className="h2">Mis Reservas</h1>

        {loading && <p className="muted">Cargando...</p>}
        {err && <p className="muted" style={{ color: '#b00020' }}>{err}</p>}

        {pendingPayments.length > 0 && (
          <div className="card" style={{ marginBottom: 16 }}>
            <h2 className="h3">Pagos sin terminar</h2>
            <p className="muted">
              La reserva se crea cuando el pago se completa. Retomá el pago para terminarla o descartalo si ya no la querés.
            </p>
            <ul className="reservation-list">
              {pendingPayments.map((p) => {
                const svc = servicesCache[p.service_id as number];
                return (
                  <li key={p.id} className="reservation-item">
                    <div>
                      <div className="reservation-title">{svc?.title ?? `Servicio #${p.service_id}`}</div>
                      <div className="reservation-meta">
                        {p.reservation_datetime && <span>{new Date(p.reservation_datetime).toLocaleString()}</span>}
                        {p.amount ? <span>{p.currency} {p.amount.toLocaleString("es-AR")}</span> : null}
                      </div>
                    </div>
                    <div className="reservation-actions">
                      <span className="chip chip--muted">Pago sin terminar</span>
                      <div className="reservation-actions__buttons">
                        <Link className="btn btn--primary" to={`/payments/${p.id}`}>Continuar el pago</Link>
                        <button className="btn btn--ghost" onClick={() => discardPayment(p.id)} disabled={discarding === p.id}>
                          {discarding === p.id ? "Descartando…" : "Descartar"}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="reservations-page-grid">
          <div className="card">
            <h2 className="h3">Reservas que solicité</h2>
            <ReservationList
              reservations={clientReservations}
              servicesCache={servicesCache}
              loading={loading && !clientReservations.length}
              emptyMessage="No realizaste reservas todavía."
            />
          </div>

          {isProvider && (
            <div className="card">
              <h2 className="h3">Reservas que debo atender</h2>
              <ReservationList
                viewer="provider"
                reservations={providerReservations}
                servicesCache={servicesCache}
                loading={loading && !providerReservations.length}
                emptyMessage="Aún no recibiste reservas de clientes."
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}