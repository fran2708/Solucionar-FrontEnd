import { Fragment, useCallback, useEffect, useState } from "react";
import AdminTabs from "../../components/AdminTabs";
import { useAuth } from "../../context/AuthContext";
import { listAllUsers, updateUser, resetUserPassword, type AdminUserSummary } from "../../services/adminUsers";
import { hasAction, type DocumentType } from "../../services/user";
import {
  listGroups,
  addUserToGroup,
  removeUserFromGroup,
  blockUser,
  unblockUser,
  type GroupPublic,
} from "../../services/groups";

const DOCUMENT_TYPES: DocumentType[] = ["DNI", "PASAPORTE", "CUIT", "CUIL"];

function friendlyError(message: string): string {
  if (message.startsWith("HTTP 403")) return "No tenés permisos para realizar esta acción.";
  if (message.startsWith("HTTP 404")) return "Este panel depende de un endpoint de backend (GET /users/) que todavía no está disponible.";
  return message;
}

// Error de una acción sobre un usuario: el backend responde "HTTP <código>: {"detail": ...}"; se muestra el detalle.
function actionError(message: string): string {
  if (message.startsWith("HTTP 403")) return friendlyError(message);
  const m = message.match(/"detail":\s*"([^"]+)"/);
  if (m) return m[1];
  if (message.startsWith("HTTP 422")) return "Revisá los datos ingresados.";
  return message;
}

export default function AdminUsers() {
  const { profile } = useAuth();
  const canBlock = hasAction(profile, "usuarios:bloquear");
  const canEdit = hasAction(profile, "usuarios:editar");
  const canReset = hasAction(profile, "usuarios:resetear_clave");
  const canAssign = hasAction(profile, "grupos:asignar_usuarios");
  const canListGroups = canAssign || hasAction(profile, "grupos:administrar"); // GET /groups/ needs one of the two
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [groups, setGroups] = useState<GroupPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Record<number, boolean>>({});
  const [blockPromptId, setBlockPromptId] = useState<number | null>(null);
  const [blockReason, setBlockReason] = useState("");
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<AdminUserSummary | null>(null);
  const [resetPromptId, setResetPromptId] = useState<number | null>(null);
  const [tempPassword, setTempPassword] = useState<{ email: string; password: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [u, g] = await Promise.all([listAllUsers(), canListGroups ? listGroups() : Promise.resolve([] as GroupPublic[])]);
      setUsers(u);
      setGroups(g);
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setLoading(false);
    }
  }, [canListGroups]);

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

  const handleSave = async () => {
    if (!form) return;
    setBusy(form.id, true);
    setError(null);
    try {
      const saved = await updateUser(form.id, {
        full_name: form.full_name,
        email: form.email,
        phone: form.phone || null,
        province: form.province || null,
        city: form.city || null,
        tipo_documento: form.tipo_documento || null,
        nro_documento: form.nro_documento || null,
        fecha_nacimiento: form.fecha_nacimiento || null,
      });
      setUsers((prev) => prev.map((u) => (u.id === saved.id ? saved : u)));
      setEditId(null);
    } catch (e) {
      setError(actionError((e as Error).message));
    } finally {
      setBusy(form.id, false);
    }
  };

  const handleReset = async (user: AdminUserSummary) => {
    setBusy(user.id, true);
    setError(null);
    try {
      const { temporary_password } = await resetUserPassword(user.id);
      setTempPassword({ email: user.email, password: temporary_password });
      setResetPromptId(null);
    } catch (e) {
      setError(actionError((e as Error).message));
    } finally {
      setBusy(user.id, false);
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
        <AdminTabs active="/admin/users" />

        <div className="card">
          <h2 className="h2">Usuarios</h2>
          <p className="muted">Editá los datos de un usuario, restablecé su contraseña, bloqueá o desbloqueá cuentas y gestioná a qué grupos pertenecen.</p>

          {tempPassword && (
            <div className="alert alert--success" style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ flex: 1 }}>
                Contraseña temporal de {tempPassword.email}: <strong>{tempPassword.password}</strong>. Se muestra una sola vez; el usuario debe cambiarla desde Mi cuenta.
              </span>
              <button type="button" className="btn btn--ghost" onClick={() => setTempPassword(null)}>
                Cerrar
              </button>
            </div>
          )}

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
                              {canBlock && (u.is_active ? (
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
                              ))}
                              {canEdit && (
                              <button
                                type="button"
                                className="btn btn--ghost"
                                disabled={busy}
                                onClick={() => { setEditId(editId === u.id ? null : u.id); setForm({ ...u }); }}
                              >
                                Editar datos
                              </button>
                              )}
                              {canReset && u.id !== profile?.id && (
                                <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => setResetPromptId(u.id)}>
                                  Restablecer contraseña
                                </button>
                              )}
                              {canAssign && (
                              <button
                                type="button"
                                className="btn btn--ghost"
                                disabled={busy}
                                onClick={() => setExpandedUserId(expandedUserId === u.id ? null : u.id)}
                              >
                                Gestionar grupos
                              </button>
                              )}
                            </div>
                          </td>
                        </tr>
                        {resetPromptId === u.id && (
                          <tr>
                            <td colSpan={6}>
                              <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "8px 0" }}>
                                <span style={{ flex: 1 }}>¿Generar una contraseña temporal para {u.email}? La actual dejará de funcionar.</span>
                                <button type="button" className="btn btn--primary" disabled={busy} onClick={() => handleReset(u)}>
                                  Confirmar
                                </button>
                                <button type="button" className="btn btn--ghost" onClick={() => setResetPromptId(null)}>
                                  Cancelar
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                        {editId === u.id && form && (
                          <tr>
                            <td colSpan={6}>
                              <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} style={{ padding: "8px 0" }}>
                                <div className="form-row">
                                  <label className="label">Nombre completo</label>
                                  <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                                </div>
                                <div className="form-row">
                                  <label className="label">Email</label>
                                  <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                                </div>
                                <div className="form-row">
                                  <label className="label">Teléfono</label>
                                  <input value={form.phone ?? ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                                </div>
                                <div className="form-row">
                                  <label className="label">Provincia</label>
                                  <input value={form.province ?? ""} onChange={(e) => setForm({ ...form, province: e.target.value })} />
                                </div>
                                <div className="form-row">
                                  <label className="label">Ciudad</label>
                                  <input value={form.city ?? ""} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                                </div>
                                <div className="form-row">
                                  <label className="label">Tipo de documento</label>
                                  <select value={form.tipo_documento ?? ""} onChange={(e) => setForm({ ...form, tipo_documento: (e.target.value || null) as DocumentType | null })}>
                                    <option value="">Seleccionar…</option>
                                    {DOCUMENT_TYPES.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
                                  </select>
                                </div>
                                <div className="form-row">
                                  <label className="label">Número de documento</label>
                                  <input value={form.nro_documento ?? ""} onChange={(e) => setForm({ ...form, nro_documento: e.target.value })} />
                                </div>
                                <div className="form-row">
                                  <label className="label">Fecha de nacimiento</label>
                                  <input type="date" value={form.fecha_nacimiento ?? ""} onChange={(e) => setForm({ ...form, fecha_nacimiento: e.target.value })} />
                                </div>
                                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                                  <button className="btn btn--primary" disabled={busy}>Guardar cambios</button>
                                  <button type="button" className="btn btn--ghost" onClick={() => setEditId(null)}>Cancelar</button>
                                </div>
                              </form>
                            </td>
                          </tr>
                        )}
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
