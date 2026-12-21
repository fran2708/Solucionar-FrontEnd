import type { ChartItem } from "./BarChart";

type Series = { name: string; items: ChartItem[]; format?: (n: number) => string; color: string };

// Gráfico de líneas en SVG (sin dependencias) para series mes a mes: muestra la tendencia.
// `extra` agrega una segunda línea con su propia escala (por ejemplo, plata junto a cantidades):
// cada línea llega a lo más alto con su máximo, y los valores van escritos en los puntos
// (la primera a la izquierda del punto y la segunda a la derecha, para que no se pisen).
export default function LineChart({ items, label, format, name = "", extra }: {
  items: ChartItem[]; label: string; format?: (n: number) => string; name?: string;
  extra?: { name: string; items: ChartItem[]; format?: (n: number) => string };
}) {
  const W = 560, H = 220, PAD = 32;
  const slot = (W - PAD * 2) / Math.max(1, items.length);
  const series: Series[] = [{ name, items, format, color: "#2563eb" }];
  if (extra) series.push({ ...extra, color: "#f97316" });
  return (
    <svg viewBox={`0 0 ${W} ${H + (extra ? 20 : 0)}`} role="img" aria-label={label} style={{ width: "100%", maxWidth: 760 }}>
      <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="#cbd5e1" />
      <line x1={PAD} y1={PAD} x2={W - PAD} y2={PAD} stroke="#e2e8f0" strokeDasharray="4 4" />
      {series.map((s, si) => {
        const max = Math.max(1, ...s.items.map((i) => i.count));
        const show = s.format ?? String;
        // Cada punto va en el centro de su columna; con un solo mes queda un punto solo.
        const pts = s.items.map((it, i) => ({
          ...it,
          x: PAD + slot * (i + 0.5),
          y: H - PAD - ((H - PAD * 2) * it.count) / max,
        }));
        return (
          <g key={si}>
            {pts.length > 1 && (
              <polyline points={pts.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" />
            )}
            {pts.map((p) => (
              <g key={p.label}>
                <circle cx={p.x} cy={p.y} r={4} fill={s.color} />
                <text
                  x={extra ? p.x + (si === 0 ? -7 : 7) : p.x}
                  y={p.y - 9}
                  textAnchor={!extra ? "middle" : si === 0 ? "end" : "start"}
                  fontSize="12"
                  fill={s.color === "#2563eb" ? "#1e40af" : "#c2410c"}
                >
                  {show(p.count)}
                </text>
              </g>
            ))}
          </g>
        );
      })}
      {items.map((it, i) => (
        <text key={it.label} x={PAD + slot * (i + 0.5)} y={H - PAD + 16} textAnchor="middle" fontSize="11" fill="#475569">{it.label}</text>
      ))}
      {extra && series.map((s, si) => (
        <g key={s.name} transform={`translate(${PAD + si * 160}, ${H + 6})`}>
          <rect width={12} height={12} rx={2} fill={s.color} />
          <text x={18} y={11} fontSize="12" fill="#0f172a">{s.name}</text>
        </g>
      ))}
    </svg>
  );
}
