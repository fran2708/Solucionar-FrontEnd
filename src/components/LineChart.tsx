import type { ChartItem } from "./BarChart";

// Gráfico de líneas en SVG (sin dependencias) para series mes a mes: muestra la tendencia.
export default function LineChart({ items, label, format }: { items: ChartItem[]; label: string; format?: (n: number) => string }) {
  const W = 560, H = 220, PAD = 32;
  const max = Math.max(1, ...items.map((i) => i.count));
  const slot = (W - PAD * 2) / Math.max(1, items.length);
  const show = format ?? String;
  // Cada punto va en el centro de su columna; con un solo mes queda un punto solo.
  const pts = items.map((it, i) => ({
    ...it,
    x: PAD + slot * (i + 0.5),
    y: H - PAD - ((H - PAD * 2) * it.count) / max,
  }));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: W }}>
      <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="#cbd5e1" />
      <line x1={PAD} y1={H - PAD - (H - PAD * 2)} x2={W - PAD} y2={H - PAD - (H - PAD * 2)} stroke="#e2e8f0" strokeDasharray="4 4" />
      {pts.length > 1 && (
        <polyline points={pts.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#2563eb" strokeWidth={2.5} strokeLinejoin="round" />
      )}
      {pts.map((p) => (
        <g key={p.label}>
          <circle cx={p.x} cy={p.y} r={4} fill="#2563eb" />
          <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="12" fill="#0f172a">{show(p.count)}</text>
          <text x={p.x} y={H - PAD + 16} textAnchor="middle" fontSize="11" fill="#475569">{p.label}</text>
        </g>
      ))}
    </svg>
  );
}
