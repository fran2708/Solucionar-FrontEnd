import { Fragment, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listAllUsers, type AdminUserSummary } from "../../services/adminUsers";
import {
  listGroups,
  addUserToGroup,
  removeUserFromGroup,
  blockUser,
  unblockUser,
  type GroupPublic,
} from "../../services/groups";

function friendlyError(message: string): string {
  if (message.startsWith("HTTP 403")) return "No tenés permisos para realizar esta acción.";
  if (message.startsWith("HTTP 404")) return "Este panel depende de un endpoint de backend (GET /users/) que todavía no está disponible.";
  return message;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [groups, setGroups] = useState<GroupPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Record<number, boolean>>({});
  const [blockPromptId, setBlockPromptId] = useState<number | null>(null);
  const [blockReason, setBlockReason] = useState("");
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [u, g] = await Promise.all([listAllUsers(), listGroups()]);
      setUsers(u);
      setGroups(g);
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setBusy = (id: number, value: boolean) => {
    setBusyIds((prev) => {
      const next = { ...prev };
      if (value) next[id] = true;
      else delete next[id];
      return next;
    });
  };

  const handleConfirmBlock = async (userId: number) => {
    setBusy(userId, true);
    setError(null);
    try {
      await blockUser(userId, { motivo: blockReason.trim() || undefined });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, is_active: false, motivo_bloqueo: blockReason.trim() || null } : u)));
      setBlockPromptId(null);
      setBlockReason("");
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(userId, false);
    }
  };

  const handleUnblock = async (userId: number) => {
    setBusy(userId, true);
    setError(null);
    try {
      await unblockUser(userId);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, is_active: true, motivo_bloqueo: null } : u)));
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(userId, false);
    }
  };

  const handleAddGroup = async (userId: number, groupId: number) => {
    setBusy(userId, true);
    setError(null);
    try {
      await addUserToGroup(userId, groupId);
      const group = groups.find((g) => g.id === groupId);
      if (group) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId && !u.groups.some((g) => g.id === groupId) ? { ...u, groups: [...u.groups, group] } : u)),
        );
      }
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(userId, false);
    }
  };

  const handleRemoveGroup = async (userId: number, groupId: number) => {
    setBusy(userId, true);
    setError(null);
    try {
      await removeUserFromGroup(userId, groupId);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, groups: u.groups.filter((g) => g.id !== groupId) } : u)),
      );
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(userId, false);
    }
  };

  return (
    <section className="section" style={{ padding: "64px 0" }}>
      <div className="container">
        <div className="account-tabs" style={{ marginBottom: 16 }}>
          <Link className="account-tab active" to="/admin/users">Usuarios</Link>
          <Link className="account-tab" to="/admin/groups">Grupos y acciones</Link>
        </div>

        <div className="card">
          <h2 className="h2">Usuarios</h2>
          <p className="muted">Bloqueá/desbloqueá usuarios y gestioná a qué grupos pertenecen.</p>

          {error && (
            <div className="alert alert--error" style={{ marginTop: 12 }}>
              {error}
              <button type="button" className="btn btn--ghost" onClick={load} style={{ marginLeft: "auto" }}>
                Reintentar
              </button>
            </div>
          )}

          {loading ? (
            <p className="muted">Cargando usuarios…</p>
          ) : users.length === 0 && !error ? (
            <p className="muted">No hay usuarios para mostrar.</p>
          ) : (
            <div className="services-table-wrapper" style={{ marginTop: 16 }}>
              <table className="services-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Email</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th>Grupos</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const busy = Boolean(busyIds[u.id]);
                    const availableGroups = groups.filter((g) => !u.groups.some((ug) => ug.id === g.id));
                    return (
                      <Fragment key={u.id}>
                        <tr>
                          <td>{u.full_name}</td>
                          <td>{u.email}</td>
                          <td>{u.role}</td>
                          <td>
                            <span className={`chip ${u.is_active ? "chip--success" : "chip--muted"}`}>
                              {u.is_active ? "Activo" : "Bloqueado"}
                            </span>
                          </td>
                          <td>
                            {u.groups.length === 0 ? (
                              <span className="muted-small">—</span>
                            ) : (
                              u.groups.map((g) => (
                                <span key={g.id} className="chip chip--muted" style={{ marginRight: 4 }}>
                                  {g.name}
                                </span>
                              ))
                            )}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <div className="services-actions">
                              {u.is_active ? (
                                <button
                                  type="button"
                                  className="btn btn--ghost"
                                  disabled={busy}
                                  onClick={() => { setBlockPromptId(u.id); setBlockReason(""); }}
                                >
                                  Bloquear
                                </button>
                              ) : (
                                <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => handleUnblock(u.id)}>
                                  Desbloquear
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn--ghost"
                                disabled={busy}
                                onClick={() => setExpandedUserId(expandedUserId === u.id ? null : u.id)}
                              >
                                Gestionar grupos
                              </button>
                            </div>
                          </td>
                        </tr>
                        {blockPromptId === u.id && (
                          <tr>
                            <td colSpan={6}>
                              <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "8px 0" }}>
                                <input
                                  placeholder="Motivo del bloqueo (opcional)"
                                  value={blockReason}
                                  onChange={(e) => setBlockReason(e.target.value)}
                                  style={{ flex: 1 }}
                                />
                                <button type="button" className="btn btn--primary" disabled={busy} onClick={() => handleConfirmBlock(u.id)}>
                                  Confirmar
                                </button>
                                <button type="button" className="btn btn--ghost" onClick={() => setBlockPromptId(null)}>
                                  Cancelar
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                        {expandedUserId === u.id && (
                          <tr>
                            <td colSpan={6}>
                              <div style={{ padding: "8px 0" }}>
                                <p className="muted-small">Grupos actuales</p>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
                                  {u.groups.length === 0 && <span className="muted-small">Sin grupos asignados.</span>}
                                  {u.groups.map((g) => (
                                    <span key={g.id} className="chip chip--success" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                      {g.name}
                                      <button
                                        type="button"
                                        className="btn btn--ghost"
                                        style={{ padding: "0 6px" }}
                                        disabled={busy}
                                        onClick={() => handleRemoveGroup(u.id, g.id)}
                                      >
                                        ×
                                      </button>
                                    </span>
                                  ))}
                                </div>
                                <p className="muted-small">Agregar a un grupo</p>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                  {availableGroups.length === 0 && <span className="muted-small">No hay más grupos disponibles.</span>}
                                  {availableGroups.map((g) => (
                                    <button
                                      key={g.id}
                                      type="button"
                                      className="btn btn--ghost"
                                      disabled={busy}
                                      onClick={() => handleAddGroup(u.id, g.id)}
                                    >
                                      + {g.name}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
