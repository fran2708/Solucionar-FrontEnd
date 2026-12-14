import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listFavorites, removeFavorite } from "../services/favorites";
import type { Service } from "../services/services";

export default function FavoritesList() {
  const [items, setItems] = useState<Service[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listFavorites().then(setItems).catch(() => setError("No se pudieron cargar tus favoritos."));
  }, []);

  async function remove(id: number) {
    setError(null);
    try {
      await removeFavorite(id);
      setItems((prev) => (prev ? prev.filter((s) => s.id !== id) : prev));
    } catch {
      setError("No se pudo quitar el favorito.");
    }
  }

  return (
    <div className="card account-card">
      <h2 className="h2">Mis favoritos</h2>
      <p className="muted">Los servicios que guardaste para más tarde.</p>
      <div className="account-card__content">
        {error && <div className="alert alert--error" role="alert">{error}</div>}
        {items === null && !error && <p className="muted">Cargando…</p>}
        {items?.length === 0 && <p className="muted">Todavía no marcaste ningún servicio como favorito.</p>}
        {items && items.length > 0 && (
          <div className="services-table-wrapper">
            <table className="services-table">
              <thead><tr><th>Servicio</th><th>Precio</th><th></th></tr></thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id}>
                    <td><div className="service-title">{s.title}</div></td>
                    <td>{s.price_to_agree ? "A convenir" : `${s.currency} ${s.price.toLocaleString()}`}</td>
                    <td style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                      <Link className="btn btn--ghost" to={`/services/${s.id}`}>Ver detalle</Link>
                      <button type="button" className="btn btn--ghost" onClick={() => remove(s.id)} aria-label={`Quitar ${s.title} de favoritos`}>Quitar</button>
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
