import { useCallback, useEffect, useState } from "react";
import AdminTabs from "../../components/AdminTabs";
import ConfirmDialog from "../../components/ConfirmDialog";
import { createCategory, deleteCategory, listCategories, updateCategory, type Category } from "../../services/services";

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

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

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [parentId, setParentId] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editParentId, setEditParentId] = useState("");

  const load = useCallback(async () => {
    try {
      setCategories(await listCategories());
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(false);
    }
  };

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await run(async () => {
      await createCategory({ name: name.trim(), slug: slug.trim(), parent_id: parentId ? Number(parentId) : null });
      setName(""); setSlug(""); setSlugTouched(false); setParentId("");
    });
  };

  const startEdit = (c: Category) => {
    setError(null);
    setEditingId(c.id);
    setEditName(c.name);
    setEditSlug(c.slug);
    setEditParentId(c.parent_id ? String(c.parent_id) : "");
  };

  const onSave = async (c: Category) => {
    await run(async () => {
      await updateCategory(c.id, { name: editName.trim(), slug: editSlug.trim(), parent_id: editParentId ? Number(editParentId) : null });
      setEditingId(null);
    });
  };

  const onDelete = async (c: Category) => {
    await run(() => deleteCategory(c.id));
  };

  const parentName = (id: number | null | undefined) => categories.find((c) => c.id === id)?.name ?? "—";

  return (
    <section className="section" style={{ padding: "64px 0" }}>
      <div className="container">
        <AdminTabs active="/admin/categories" />
        {error && <div className="alert alert--error" role="alert" style={{ marginBottom: 16 }}>{error}</div>}
        <div className="card">
          <h2 className="h2">Categorías</h2>
          <p className="muted">Rubros en los que los proveedores publican servicios. Se pueden editar el nombre, el identificador y la categoría padre. No se elimina una categoría con servicios o subcategorías.</p>

          <form onSubmit={onCreate} className="filter-bar">
            <div style={{ flex: 2 }}>
              <label className="label">Nombre</label>
              <input
                value={name}
                onChange={(e) => { setName(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }}
                required
              />
            </div>
            <div style={{ flex: 2 }}>
              <label className="label">Identificador (slug)</label>
              <input value={slug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} required />
            </div>
            <div style={{ flex: 2 }}>
              <label className="label">Categoría padre</label>
              <select value={parentId} onChange={(e) => setParentId(e.target.value)}>
                <option value="">Ninguna</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <button className="btn btn--primary" disabled={busy}>Crear categoría</button>
          </form>

          {loading ? (
            <p className="muted">Cargando…</p>
          ) : (
            <div className="services-table-wrapper" style={{ marginTop: 16 }}>
              <table className="services-table">
                <thead><tr><th>Nombre</th><th>Slug</th><th>Padre</th><th></th></tr></thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.id}>
                      {editingId === c.id ? (
                        <>
                          <td><input aria-label="Nombre de la categoría" value={editName} onChange={(e) => setEditName(e.target.value)} /></td>
                          <td><input aria-label="Identificador de la categoría" value={editSlug} onChange={(e) => setEditSlug(e.target.value)} /></td>
                          <td>
                            <select aria-label="Categoría padre de la categoría" value={editParentId} onChange={(e) => setEditParentId(e.target.value)}>
                              <option value="">Ninguna</option>
                              {categories.filter((o) => o.id !== c.id).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                            </select>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <button type="button" className="btn btn--primary" disabled={busy || !editName.trim() || !editSlug.trim()} onClick={() => onSave(c)}>Guardar</button>{" "}
                            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => setEditingId(null)}>Cancelar</button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td>{c.name}</td>
                          <td>{c.slug}</td>
                          <td>{parentName(c.parent_id)}</td>
                          <td style={{ textAlign: "right" }}>
                            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => startEdit(c)}>Editar</button>{" "}
                            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => setToDelete(c)}>Eliminar</button>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {toDelete && (
        <ConfirmDialog
          title={`¿Eliminar la categoría ${toDelete.name}?`}
          confirmLabel="Eliminar"
          onCancel={() => setToDelete(null)}
          onConfirm={() => { const c = toDelete; setToDelete(null); onDelete(c); }}
        />
      )}
    </section>
  );
}
