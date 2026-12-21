export type ChartItem = { label: string; count: number };

// Gráfico de barras simple en SVG (sin dependencias).
export default function BarChart({ items, label, format }: { items: ChartItem[]; label: string; format?: (n: number) => string }) {
  const W = 560, H = 220, PAD = 32;
  const max = Math.max(1, ...items.map((i) => i.count));
  const slot = (W - PAD * 2) / Math.max(1, items.length);
  const show = format ?? String;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: 760 }}>
      <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="#cbd5e1" />
      {items.map((it, i) => {
        const h = ((H - PAD * 2) * it.count) / max;
        const x = PAD + i * slot + slot * 0.2;
        return (
          <g key={it.label}>
            <rect x={x} y={H - PAD - h} width={slot * 0.6} height={h} rx={3} fill="#2563eb" />
            <text x={x + slot * 0.3} y={H - PAD - h - 6} textAnchor="middle" fontSize="12" fill="#0f172a">{show(it.count)}</text>
            <text x={x + slot * 0.3} y={H - PAD + 16} textAnchor="middle" fontSize="11" fill="#475569">{it.label}</text>
          </g>
        );
      })}
    </svg>
  );
}
