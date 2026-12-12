import { useCallback, useEffect, useState } from 'react';
import { api, type FeatureType, type Garden, type PlantStatus, type Variety } from './api';
import { env } from './env';
import { GardenMap, type Selection } from './components/GardenMap';
import { Garden3D } from './components/Garden3D';
import { FEATURE_LABEL, STATUS_LABEL, isLine } from './theme';
import { exportData, importData, resetData } from './localApi';

function downloadBackup() {
  const blob = new Blob([exportData()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `vuon-hong-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

type Tool = 'select' | 'plant' | FeatureType;
const TOOLS: [Tool, string][] = [
  ['select', '👆 Chọn'], ['plant', '🌹 Trồng cây'], ['gate', FEATURE_LABEL.gate],
  ['ditch', FEATURE_LABEL.ditch], ['path', FEATURE_LABEL.path], ['note', FEATURE_LABEL.note],
];
const DEFAULT_WIDTH: Record<FeatureType, number> = { gate: 2, ditch: 0.8, path: 1.2, note: 1 };

export default function App() {
  const [garden, setGarden] = useState<Garden | null>(null);
  const [varieties, setVarieties] = useState<Variety[]>([]);
  const [selection, setSelection] = useState<Selection>(null);
  const [view, setView] = useState<'2d' | '3d'>('3d');
  const [tool, setTool] = useState<Tool>('select');
  const [draft, setDraft] = useState<[number, number][]>([]);
  const [showLabels, setShowLabels] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [first] = await api.gardens();
      const [g, v] = await Promise.all([api.garden(first.id), api.varieties()]);
      setGarden(g);
      setVarieties(v);
      setError(null);
    } catch (e) {
      setError(`Không kết nối được API: ${(e as Error).message}`);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const run = async (fn: () => Promise<unknown>) => {
    try { await fn(); await load(); } catch (e) { setError((e as Error).message); }
  };

  const pickTool = (t: Tool) => { setTool(t); setDraft([]); };

  if (!garden) return <main className="app"><h1>{env.appTitle}</h1><p>{error ?? 'Đang tải…'}</p></main>;

  const plant = selection?.kind === 'plant' ? garden.plants.find((p) => p.id === selection.id) : undefined;
  const feature = selection?.kind === 'feature' ? garden.features.find((f) => f.id === selection.id) : undefined;

  const onCell = (x: number, y: number) => {
    const occupied = garden.plants.some((p) => p.x === x && p.y === y);
    if (tool === 'select') return setSelection(null);
    if (tool === 'plant') {
      if (occupied) return;
      return run(async () => {
        const p = await api.addPlant(garden.id, { x, y, variety_id: varieties[0]?.id ?? null });
        setSelection({ kind: 'plant', id: p.id });
      });
    }
    const pt: [number, number] = [x + 0.5, y + 0.5];
    if (isLine(tool)) return setDraft((d) => [...d, pt]);
    // cổng / ghi chú: một điểm
    run(async () => {
      const f = await api.addFeature(garden.id, {
        type: tool, points: [pt], width: DEFAULT_WIDTH[tool],
        label: tool === 'gate' ? 'Cổng' : 'Ghi chú mới',
      });
      setSelection({ kind: 'feature', id: f.id });
      setTool('select');
    });
  };

  const finishLine = () => {
    if (!isLine(tool as FeatureType) || draft.length < 2) return;
    const type = tool as FeatureType;
    run(async () => {
      const f = await api.addFeature(garden.id, {
        type, points: draft, width: DEFAULT_WIDTH[type], label: type === 'ditch' ? 'Mương nước' : 'Lối đi',
      });
      setDraft([]);
      setTool('select');
      setSelection({ kind: 'feature', id: f.id });
    });
  };

  const counts = garden.plants.reduce<Record<string, number>>((acc, p) => ((acc[p.status] = (acc[p.status] ?? 0) + 1), acc), {});
  const mapProps = { garden, selection, draft, onSelect: setSelection, onCell };

  return (
    <main className="app">
      <header>
        <h1>🌹 {env.appTitle}</h1>
        <p className="muted">
          {garden.name} · {garden.grid_cols}×{garden.grid_rows} ô ({garden.cell_size_cm} cm/ô) · {garden.plants.length} cây
          {Object.entries(counts).map(([s, n]) => ` · ${STATUS_LABEL[s as PlantStatus]}: ${n}`)}
        </p>
        {error && <p className="error">{error}</p>}
      </header>

      <div className="toolbar">
        <div className="seg">
          <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>3D</button>
          <button className={view === '2d' ? 'on' : ''} onClick={() => setView('2d')}>2D</button>
        </div>
        <div className="seg">
          {TOOLS.map(([t, label]) => (
            <button key={t} className={tool === t ? 'on' : ''} onClick={() => pickTool(t)}>{label}</button>
          ))}
        </div>
        <label className="check"><input type="checkbox" checked={showLabels} onChange={(e) => setShowLabels(e.target.checked)} /> Hiện nhãn</label>
        {env.dataMode === 'local' && (
          <div className="seg backup" title="Dữ liệu đang lưu trong trình duyệt này">
            <button onClick={downloadBackup}>⬇️ Sao lưu</button>
            <label className="file-btn">⬆️ Khôi phục
              <input type="file" accept="application/json,.json" hidden onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                if (!confirm('Thay toàn bộ dữ liệu hiện tại bằng file này?')) return;
                run(async () => { importData(await file.text()); setSelection(null); });
              }} />
            </label>
            <button onClick={() => confirm('Xoá hết và nạp lại dữ liệu mẫu?') && run(async () => { resetData(); setSelection(null); })}>
              ↺ Dữ liệu mẫu
            </button>
          </div>
        )}
      </div>
      {env.dataMode === 'local' && (
        <p className="muted small">💾 Dữ liệu được lưu ngay trong trình duyệt này. Hãy bấm "Sao lưu" thường xuyên để không mất dữ liệu.</p>
      )}
      {isLine(tool as FeatureType) && (
        <p className="drawing">
          Bấm lần lượt các ô để vẽ {tool === 'ditch' ? 'mương' : 'lối đi'} ({draft.length} điểm).{' '}
          <button disabled={draft.length < 2} onClick={finishLine}>✔ Hoàn tất</button>{' '}
          <button onClick={() => setDraft([])}>Xoá nét</button>
        </p>
      )}

      <div className="layout">
        {view === '3d' ? <Garden3D {...mapProps} showLabels={showLabels} /> : <GardenMap {...mapProps} />}

        <aside className="panel">
          {plant ? (
            <>
              <h2>🌹 {plant.code ?? `Cây #${plant.id}`}</h2>
              <p className="muted">Vị trí ô ({plant.x}, {plant.y}) · Trồng: {plant.planted_at ?? '—'}</p>
              <label>Mã cây
                <input defaultValue={plant.code ?? ''} key={`c${plant.id}`}
                  onBlur={(e) => run(() => api.updatePlant(plant.id, { code: e.target.value || null }))} />
              </label>
              <label>Giống
                <select value={plant.variety_id ?? ''}
                  onChange={(e) => run(() => api.updatePlant(plant.id, { variety_id: Number(e.target.value) || null }))}>
                  <option value="">— chưa chọn —</option>
                  {varieties.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
              </label>
              <label>Tình trạng
                <select value={plant.status}
                  onChange={(e) => run(() => api.updatePlant(plant.id, { status: e.target.value as PlantStatus }))}>
                  {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
              <label>Ghi chú
                <textarea rows={4} defaultValue={plant.notes ?? ''} key={`n${plant.id}`} placeholder="Ví dụ: hay bị rệp, cần cọc chống…"
                  onBlur={(e) => run(() => api.updatePlant(plant.id, { notes: e.target.value || null }))} />
              </label>
              <button className="danger" onClick={() => run(async () => { await api.deletePlant(plant.id); setSelection(null); })}>
                Xoá cây
              </button>
            </>
          ) : feature ? (
            <>
              <h2>{FEATURE_LABEL[feature.type]}</h2>
              <label>Tên
                <input defaultValue={feature.label ?? ''} key={`fl${feature.id}`}
                  onBlur={(e) => run(() => api.updateFeature(feature.id, { label: e.target.value || null }))} />
              </label>
              {feature.type !== 'note' && (
                <label>Bề rộng (ô · 1 ô = {garden.cell_size_cm} cm)
                  <input type="number" step={0.1} min={0.2} defaultValue={feature.width} key={`fw${feature.id}`}
                    onBlur={(e) => run(() => api.updateFeature(feature.id, { width: Number(e.target.value) || 1 }))} />
                </label>
              )}
              <label>Ghi chú
                <textarea rows={4} defaultValue={feature.notes ?? ''} key={`fn${feature.id}`}
                  onBlur={(e) => run(() => api.updateFeature(feature.id, { notes: e.target.value || null }))} />
              </label>
              <button className="danger" onClick={() => run(async () => { await api.deleteFeature(feature.id); setSelection(null); })}>
                Xoá
              </button>
            </>
          ) : (
            <>
              <p className="muted">Bấm vào cây, cổng, mương hoặc ghi chú để xem và sửa. Chọn công cụ phía trên để thêm mới.</p>
              <h3>Chú thích</h3>
              <ul className="legend">
                {Object.entries(FEATURE_LABEL).map(([k, v]) => <li key={k}>{v}</li>)}
                {Object.entries(STATUS_LABEL).map(([k, v]) => <li key={k}><span className={`dot ${k}`} /> Cây {v.toLowerCase()}</li>)}
              </ul>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
