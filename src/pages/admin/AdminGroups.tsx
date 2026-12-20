import { Fragment, useCallback, useEffect, useState } from "react";
import AdminTabs from "../../components/AdminTabs";
import ConfirmDialog from "../../components/ConfirmDialog";
import {
  listGroups,
  createGroup,
  updateGroup,
  deleteGroup,
  listActions,
  createAction,
  assignActionToGroup,
  revokeActionFromGroup,
  type GroupPublic,
  type ActionPublic,
} from "../../services/groups";

function friendlyError(message: string): string {
  if (message.startsWith("HTTP 403")) return "No tenés permisos para realizar esta acción.";
  const i = message.indexOf("{");
  if (i !== -1) {
    try {
      const d = JSON.parse(message.slice(i))?.detail;
      if (typeof d === "string") return d;
    } catch { /* se muestra el mensaje crudo */ }
  }
  return message;
}

export default function AdminGroups() {
  const [groups, setGroups] = useState<GroupPublic[]>([]);
  const [actions, setActions] = useState<ActionPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [expandedGroupId, setExpandedGroupId] = useState<number | null>(null);

  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDescription, setNewGroupDescription] = useState("");

  const [newActionName, setNewActionName] = useState("");
  const [newActionModulo, setNewActionModulo] = useState("");
  const [newActionDescription, setNewActionDescription] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [g, a] = await Promise.all([listGroups(), listActions()]);
      setGroups(g);
      setActions(a);
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const created = await createGroup({ name: newGroupName.trim(), description: newGroupDescription.trim() || undefined });
      setGroups((prev) => [...prev, created]);
      setNewGroupName("");
      setNewGroupDescription("");
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActionName.trim() || !newActionModulo.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const created = await createAction({
        name: newActionName.trim(),
        modulo: newActionModulo.trim(),
        description: newActionDescription.trim() || undefined,
      });
      setActions((prev) => [...prev, created]);
      setNewActionName("");
      setNewActionModulo("");
      setNewActionDescription("");
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(false);
    }
  };

  const reloadGroups = async () => setGroups(await listGroups());

  const [dialog, setDialog] = useState<{ kind: "rename" | "delete"; group: GroupPublic } | null>(null);

  const handleRename = async (g: GroupPublic, name: string) => {
    if (!name.trim() || name.trim() === g.name) return;
    await runAction(() => updateGroup(g.id, { name: name.trim() }));
  };

  const handleToggleActive = (g: GroupPublic) => runAction(() => updateGroup(g.id, { active: !g.active }));

  const handleDelete = (g: GroupPublic) => runAction(() => deleteGroup(g.id));

  const runAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await reloadGroups();
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAction = async (group: GroupPublic, action: ActionPublic, assigned: boolean) => {
    setBusy(true);
    setError(null);
    try {
      if (assigned) {
        await revokeActionFromGroup(group.id, action.id);
      } else {
        await assignActionToGroup(group.id, action.id);
      }
      const refreshed = await listGroups();
      setGroups(refreshed);
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="section" style={{ padding: "64px 0" }}>
      <div className="container">
        <AdminTabs active="/admin/groups" />

        {error && (
          <div className="alert alert--error" style={{ marginBottom: 16 }}>
            {error}
            <button type="button" className="btn btn--ghost" onClick={load} style={{ marginLeft: "auto" }}>
              Reintentar
            </button>
          </div>
        )}

        {loading ? (
          <p className="muted">Cargando…</p>
        ) : (
          <>
            <div className="card" style={{ marginBottom: 24 }}>
              <h2 className="h2">Grupos</h2>
              <p className="muted">Creá grupos y definí qué acciones tiene cada uno.</p>

              <form onSubmit={handleCreateGroup} className="filter-bar">
                <div style={{ flex: 1 }}>
                  <label className="label">Nombre</label>
                  <input value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} required />
                </div>
                <div style={{ flex: 2 }}>
                  <label className="label">Descripción</label>
                  <input value={newGroupDescription} onChange={(e) => setNewGroupDescription(e.target.value)} />
                </div>
                <button className="btn btn--primary" disabled={busy}>Crear grupo</button>
              </form>

              <div className="services-table-wrapper" style={{ marginTop: 16 }}>
                <table className="services-table">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Descripción</th>
                      <th>Activo</th>
                      <th>Acciones asignadas</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map((g) => (
                      <Fragment key={g.id}>
                        <tr>
                          <td>{g.name}</td>
                          <td>{g.description ?? "—"}</td>
                          <td>
                            <span className={`chip ${g.active ? "chip--success" : "chip--muted"}`}>
                              {g.active ? "Activo" : "Inactivo"}
                            </span>
                          </td>
                          <td>{g.actions.length}</td>
                          <td>
                            <div className="services-actions" style={{ flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="btn btn--ghost"
                              onClick={() => setExpandedGroupId(expandedGroupId === g.id ? null : g.id)}
                            >
                              Gestionar acciones
                            </button>
                            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => setDialog({ kind: "rename", group: g })}>Renombrar</button>
                            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => handleToggleActive(g)}>
                              {g.active ? "Desactivar" : "Activar"}
                            </button>
                            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => setDialog({ kind: "delete", group: g })}>Eliminar</button>
                            </div>
                          </td>
                        </tr>
                        {expandedGroupId === g.id && (
                          <tr>
                            <td colSpan={5}>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "8px 0" }}>
                                {actions.length === 0 && <span className="muted-small">Todavía no hay acciones creadas.</span>}
                                {actions.map((a) => {
                                  const assigned = g.actions.some((ga) => ga.id === a.id);
                                  return (
                                    <button
                                      key={a.id}
                                      type="button"
                                      className={`chip ${assigned ? "chip--success" : "chip--muted"}`}
                                      style={{ border: "none", cursor: "pointer" }}
                                      disabled={busy}
                                      onClick={() => handleToggleAction(g, a, assigned)}
                                      title={`${a.modulo}:${a.name}`}
                                    >
                                      {assigned ? "✓ " : "+ "}
                                      {a.modulo}:{a.name}
                                    </button>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h2 className="h2">Acciones</h2>
              <p className="muted">Cada acción se identifica por módulo y nombre (ej. "usuarios:administrar_permisos").</p>

              <form onSubmit={handleCreateAction} className="filter-bar">
                <div style={{ flex: 1 }}>
                  <label className="label">Módulo</label>
                  <input value={newActionModulo} onChange={(e) => setNewActionModulo(e.target.value)} required />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="label">Nombre</label>
                  <input value={newActionName} onChange={(e) => setNewActionName(e.target.value)} required />
                </div>
                <div style={{ flex: 2 }}>
                  <label className="label">Descripción</label>
                  <input value={newActionDescription} onChange={(e) => setNewActionDescription(e.target.value)} />
                </div>
                <button className="btn btn--primary" disabled={busy}>Crear acción</button>
              </form>

              <div className="services-table-wrapper" style={{ marginTop: 16 }}>
                <table className="services-table">
                  <thead>
                    <tr>
                      <th>Módulo</th>
                      <th>Nombre</th>
                      <th>Descripción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {actions.map((a) => (
                      <tr key={a.id}>
                        <td>{a.modulo}</td>
                        <td>{a.name}</td>
                        <td>{a.description ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
      {dialog?.kind === "rename" && (
        <ConfirmDialog
          title="Renombrar grupo"
          inputLabel="Nuevo nombre"
          initialValue={dialog.group.name}
          confirmLabel="Guardar"
          onCancel={() => setDialog(null)}
          onConfirm={(name) => { const g = dialog.group; setDialog(null); handleRename(g, name); }}
        />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title={`¿Eliminar el grupo ${dialog.group.name}?`}
          confirmLabel="Eliminar"
          onCancel={() => setDialog(null)}
          onConfirm={() => { const g = dialog.group; setDialog(null); handleDelete(g); }}
        />
      )}
    </section>
  );
}
