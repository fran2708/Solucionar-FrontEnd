type Props = { active: boolean; onClick: () => void; withLabel?: boolean };

export default function FavoriteButton({ active, onClick, withLabel }: Props) {
  const label = active ? "Quitar de favoritos" : "Marcar como favorito";
  return (
    <button
      type="button"
      className={withLabel ? "btn btn--ghost" : undefined}
      aria-label={withLabel ? undefined : label}
      aria-pressed={active}
      title={withLabel ? undefined : label}
      onClick={onClick}
      style={withLabel ? undefined : {
        width: 36, height: 36, borderRadius: 999, border: "1px solid #dbe1ff", background: "#fff",
        cursor: "pointer", fontSize: 18, lineHeight: 1, color: active ? "#e11d48" : "#64748b",
        display: "inline-flex", alignItems: "center", justifyContent: "center",
      }}
    >
      <span aria-hidden="true" style={withLabel ? { color: active ? "#e11d48" : undefined } : undefined}>{active ? "♥" : "♡"}</span>
      {withLabel && <span style={{ marginLeft: 6 }}>{active ? "En favoritos" : "Guardar en favoritos"}</span>}
    </button>
  );
}
