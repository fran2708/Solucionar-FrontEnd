import { useState } from "react";
import { changePassword } from "../services/auth";

function detailOf(message: string): string {
  const i = message.indexOf("{");
  if (i === -1) return message;
  try {
    const d = JSON.parse(message.slice(i))?.detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d)) return "La nueva contraseña debe tener al menos 8 caracteres.";
  } catch { /* se muestra el mensaje crudo */ }
  return message;
}

export default function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (next.length < 8) return setMsg({ ok: false, text: "La nueva contraseña debe tener al menos 8 caracteres." });
    if (next !== repeat) return setMsg({ ok: false, text: "Las contraseñas nuevas no coinciden." });
    setBusy(true);
    try {
      await changePassword(current, next);
      setCurrent(""); setNext(""); setRepeat("");
      setMsg({ ok: true, text: "Contraseña actualizada." });
    } catch (err) {
      setMsg({ ok: false, text: detailOf((err as Error).message) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card form account-card" style={{ marginTop: 24 }}>
      <h2 className="h2">Cambiar contraseña</h2>
      <form onSubmit={onSubmit} className="account-card__content">
        <div className="form-row">
          <label className="label">Contraseña actual</label>
          <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </div>
        <div className="form-row">
          <label className="label">Contraseña nueva</label>
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} required />
        </div>
        <div className="form-row">
          <label className="label">Repetir contraseña nueva</label>
          <input type="password" value={repeat} onChange={(e) => setRepeat(e.target.value)} required />
        </div>
        {msg && <div className={msg.ok ? "muted" : "alert alert--error"} role="status">{msg.text}</div>}
        <div className="actions account-card__actions">
          <button className="btn btn--primary" disabled={busy}>{busy ? "Guardando…" : "Cambiar contraseña"}</button>
        </div>
      </form>
    </div>
  );
}
