import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { addFavorite, FAVORITES_ACTION, listFavoriteIds, removeFavorite } from "../services/favorites";
import { hasAction } from "../services/user";

// Favoritos del usuario: un solo pedido de ids y un toggle por servicio.
// Sin la acción favoritos:gestionar no pide nada y `enabled` queda en false (la UI oculta los corazones).
export function useFavorites() {
  const { profile } = useAuth();
  const enabled = hasAction(profile, FAVORITES_ACTION);
  const [ids, setIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    listFavoriteIds()
      .then((list) => { if (!cancelled) setIds(new Set(list)); })
      .catch(() => { if (!cancelled) setError("No se pudieron cargar tus favoritos."); });
    return () => { cancelled = true; };
  }, [enabled]);

  const toggle = useCallback(async (serviceId: number) => {
    setError(null);
    const wasFavorite = ids.has(serviceId);
    try {
      await (wasFavorite ? removeFavorite(serviceId) : addFavorite(serviceId));
      setIds((prev) => {
        const next = new Set(prev);
        if (wasFavorite) next.delete(serviceId); else next.add(serviceId);
        return next;
      });
    } catch {
      setError("No se pudo actualizar el favorito.");
    }
  }, [ids]);

  return { enabled, has: (serviceId: number) => ids.has(serviceId), toggle, error, userId: profile?.id ?? null };
}
