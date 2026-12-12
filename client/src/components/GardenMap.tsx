import type { Feature, Garden, Plant } from '../api';
import { FEATURE_COLOR, STATUS_COLOR, isLine } from '../theme';

const CELL = 36;

export type Selection = { kind: 'plant'; id: number } | { kind: 'feature'; id: number } | null;

interface Props {
  garden: Garden;
  selection: Selection;
  /** Các điểm đang vẽ dở (mương/lối đi) */
  draft: [number, number][];
  onSelect: (s: Selection) => void;
  onCell: (x: number, y: number) => void;
}

const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${x * CELL},${y * CELL}`).join(' ');

function FeatureShape({ f, selected }: { f: Feature; selected: boolean }) {
  const color = FEATURE_COLOR[f.type];
  const [x0, y0] = f.points[0];
  const sel = selected ? { stroke: '#1565c0', strokeWidth: 3 } : {};

  if (f.type === 'ditch' || f.type === 'path') {
    return (
      <>
        {selected && <polyline points={poly(f.points)} fill="none" stroke="#1565c0" strokeOpacity={0.35}
          strokeWidth={f.width * CELL + 8} strokeLinecap="round" strokeLinejoin="round" />}
        <polyline points={poly(f.points)} fill="none" stroke={color} strokeWidth={f.width * CELL}
          strokeLinecap="round" strokeLinejoin="round" opacity={f.type === 'path' ? 0.75 : 0.9} />
        {f.type === 'ditch' && (
          <polyline points={poly(f.points)} fill="none" stroke="#ffffff" strokeWidth={1.5}
            strokeDasharray="6 8" opacity={0.8} />
        )}
      </>
    );
  }
  if (f.type === 'gate') {
    const w = f.width * CELL;
    return (
      <g transform={`translate(${x0 * CELL}, ${y0 * CELL})`}>
        <rect x={-w / 2} y={-6} width={w} height={12} rx={3} fill={color} {...sel} />
        <rect x={-w / 2 - 4} y={-9} width={6} height={18} fill="#5d4037" />
        <rect x={w / 2 - 2} y={-9} width={6} height={18} fill="#5d4037" />
      </g>
    );
  }
  // note
  return (
    <g transform={`translate(${x0 * CELL}, ${y0 * CELL})`}>
      <circle r={10} fill={color} {...sel} />
      <text y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">!</text>
    </g>
  );
}

export function GardenMap({ garden, selection, draft, onSelect, onCell }: Props) {
  const { grid_cols: cols, grid_rows: rows } = garden;

  return (
    <svg className="map" viewBox={`-4 -16 ${cols * CELL + 8} ${rows * CELL + 20}`} role="img" aria-label={`Sơ đồ ${garden.name}`}>
      {/* Lưới */}
      {Array.from({ length: rows }, (_, y) =>
        Array.from({ length: cols }, (_, x) => (
          <rect key={`${x}-${y}`} x={x * CELL} y={y * CELL} width={CELL} height={CELL}
            className="cell" onClick={() => onCell(x, y)} />
        )),
      )}

      {/* Luống */}
      {garden.beds.map((b) => (
        <g key={b.id} pointerEvents="none">
          <rect x={b.x * CELL} y={b.y * CELL} width={b.w * CELL} height={b.h * CELL}
            fill={b.color} fillOpacity={0.7} stroke="#7cb342" strokeDasharray="4 3" rx={6} />
          <text x={b.x * CELL + 6} y={b.y * CELL - 4} className="bed-label">{b.name}</text>
        </g>
      ))}

      {/* Lối đi, mương, cổng, ghi chú */}
      {/* Vẽ mương/lối đi trước để cổng và ghi chú nằm trên */}
      {[...garden.features].sort((a, b) => Number(isLine(b.type)) - Number(isLine(a.type))).map((f) => (
        <g key={f.id} className="feature" onClick={() => onSelect({ kind: 'feature', id: f.id })}>
          <title>{f.label ?? ''}</title>
          <FeatureShape f={f} selected={selection?.kind === 'feature' && selection.id === f.id} />
        </g>
      ))}
      {garden.features.filter((f) => f.label).map((f) => {
        const [x, y] = f.points[f.type === 'ditch' || f.type === 'path' ? Math.floor(f.points.length / 2) : 0];
        return (
          <text key={`l${f.id}`} x={x * CELL + 14} y={y * CELL - 8} className="feature-label">{f.label}</text>
        );
      })}

      {/* Cây hồng */}
      {garden.plants.map((p) => (
        <g key={p.id} className="plant"
          transform={`translate(${p.x * CELL + CELL / 2}, ${p.y * CELL + CELL / 2})`}
          onClick={() => onSelect({ kind: 'plant', id: p.id })}>
          <title>{`${p.code ?? '#' + p.id} – ${p.variety_name ?? 'Chưa rõ giống'}${p.notes ? '\n' + p.notes : ''}`}</title>
          <circle r={CELL * 0.4} fill={p.flower_color ?? '#e0245e'} stroke={STATUS_COLOR[p.status]}
            strokeWidth={selection?.kind === 'plant' && selection.id === p.id ? 4 : 2} />
          <text y={4} textAnchor="middle" className="plant-label">{p.code ?? ''}</text>
          {p.notes && <circle cx={CELL * 0.32} cy={-CELL * 0.32} r={4} fill={FEATURE_COLOR.note} />}
        </g>
      ))}

      {/* Nét đang vẽ */}
      {draft.length > 0 && (
        <g pointerEvents="none">
          <polyline points={poly(draft)} fill="none" stroke="#1565c0" strokeWidth={3} strokeDasharray="6 4" />
          {draft.map(([x, y], i) => <circle key={i} cx={x * CELL} cy={y * CELL} r={4} fill="#1565c0" />)}
        </g>
      )}
    </svg>
  );
}
