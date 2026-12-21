import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type Notification,
} from "../services/notifications";

const POLL_MS = 30_000;
export const REFRESH_EVENT = "notifications:refresh";

export default function NotificationBell() {
  const nav = useNavigate();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const refreshCount = useCallback(() => {
    getUnreadCount().then((r) => setUnread(r.count)).catch(() => {});
  }, []);

  useEffect(() => {
    refreshCount();
    const t = window.setInterval(refreshCount, POLL_MS);
    // pages dispatch this after an action that notifies the user, so the badge doesn't wait for the poll
    window.addEventListener(REFRESH_EVENT, refreshCount);
    return () => {
      window.clearInterval(t);
      window.removeEventListener(REFRESH_EVENT, refreshCount);
    };
  }, [refreshCount]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (!next) return;
    setLoading(true);
    try {
      setItems(await listNotifications());
      refreshCount();
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  async function onSelect(n: Notification) {
    if (!n.read) {
      await markNotificationRead(n.id).catch(() => {});
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnread((c) => Math.max(0, c - 1));
    }
    setOpen(false);
    if (n.link) nav(n.link);
  }

  async function onReadAll() {
    await markAllNotificationsRead().catch(() => {});
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    setUnread(0);
  }

  return (
    <div className="bell" ref={box}>
      <button
        type="button"
        className="btn btn--ghost bell__btn"
        aria-label={unread ? `Notificaciones (${unread} sin leer)` : "Notificaciones"}
        aria-expanded={open}
        onClick={toggle}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && <span className="bell__badge">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {open && (
        <div className="bell__panel" role="region" aria-label="Notificaciones">
          <div className="bell__header">
            <strong>Notificaciones</strong>
            <button type="button" className="bell__link" onClick={onReadAll} disabled={unread === 0}>Marcar todas como leídas</button>
          </div>
          {loading ? (
            <p className="muted-small bell__empty">Cargando…</p>
          ) : items.length === 0 ? (
            <p className="muted-small bell__empty">No tenés notificaciones.</p>
          ) : (
            <ul className="bell__list">
              {items.map((n) => (
                <li key={n.id}>
                  <button type="button" className={`bell__item ${n.read ? "" : "bell__item--unread"}`} onClick={() => onSelect(n)}>
                    <span>{n.message}</span>
                    <span className="muted-small">{new Date(n.created_at + "Z").toLocaleString()}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
