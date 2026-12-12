import { useMemo, useState } from 'react';
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import { Grid, Html, OrbitControls } from '@react-three/drei';
import type { Feature, Garden, Plant } from '../api';
import { FEATURE_COLOR, STATUS_COLOR } from '../theme';
import type { Selection } from './GardenMap';

// 1 ô lưới = 1 đơn vị 3D. Toạ độ ô (x, y) → không gian 3D (x, 0, y).

interface Props {
  garden: Garden;
  selection: Selection;
  draft: [number, number][];
  showLabels: boolean;
  onSelect: (s: Selection) => void;
  onCell: (x: number, y: number) => void;
}

const stop = (fn: () => void) => (e: ThreeEvent<MouseEvent>) => {
  e.stopPropagation();
  fn();
};

function Label({ children, y = 1.2, tone = 'default' }: { children: React.ReactNode; y?: number; tone?: 'default' | 'strong' }) {
  return (
    <Html position={[0, y, 0]} center distanceFactor={14} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <div className={`label3d ${tone}`}>{children}</div>
    </Html>
  );
}

/** Dải phẳng chạy theo đường gấp khúc (dùng cho mương và lối đi). */
function Strip({ points, width, height, y, color, opacity = 1 }: {
  points: [number, number][]; width: number; height: number; y: number; color: string; opacity?: number;
}) {
  const segs = useMemo(() => points.slice(1).map((b, i) => {
    const a = points[i];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    return { cx: (a[0] + b[0]) / 2, cz: (a[1] + b[1]) / 2, len: Math.hypot(dx, dz), angle: Math.atan2(dz, dx) };
  }), [points]);
  return (
    <>
      {segs.map((s, i) => (
        <mesh key={i} position={[s.cx, y, s.cz]} rotation={[0, -s.angle, 0]} receiveShadow>
          <boxGeometry args={[s.len + width, height, width]} />
          <meshStandardMaterial color={color} transparent={opacity < 1} opacity={opacity} roughness={0.4} />
        </mesh>
      ))}
    </>
  );
}

function FeatureMesh({ f, selected, showLabels, onSelect }: {
  f: Feature; selected: boolean; showLabels: boolean; onSelect: () => void;
}) {
  const [x, z] = f.points[0];
  const mid = f.points[Math.floor(f.points.length / 2)];
  const hl = selected ? '#1565c0' : undefined;

  switch (f.type) {
    case 'ditch':
      return (
        <group onClick={stop(onSelect)}>
          {/* bờ mương */}
          <Strip points={f.points} width={f.width + 0.3} height={0.12} y={0.03} color={hl ?? '#7a6a4f'} />
          {/* mặt nước */}
          <Strip points={f.points} width={f.width} height={0.1} y={0.06} color="#4fa3d9" opacity={0.85} />
          {(showLabels || selected) && f.label && <group position={[mid[0], 0, mid[1]]}><Label y={0.8}>💧 {f.label}</Label></group>}
        </group>
      );
    case 'path':
      return (
        <group onClick={stop(onSelect)}>
          <Strip points={f.points} width={f.width} height={0.04} y={0.02} color={hl ?? FEATURE_COLOR.path} />
          {(showLabels || selected) && f.label && <group position={[mid[0], 0, mid[1]]}><Label y={0.5}>{f.label}</Label></group>}
        </group>
      );
    case 'gate': {
      const w = f.width;
      return (
        <group position={[x, 0, z]} onClick={stop(onSelect)}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[(s * (w + 0.2)) / 2, 0.9, 0]} castShadow>
              <boxGeometry args={[0.2, 1.8, 0.2]} />
              <meshStandardMaterial color={hl ?? '#5d4037'} />
            </mesh>
          ))}
          {/* xà ngang */}
          <mesh position={[0, 1.85, 0]} castShadow>
            <boxGeometry args={[w + 0.5, 0.15, 0.2]} />
            <meshStandardMaterial color={hl ?? '#5d4037'} />
          </mesh>
          {/* hai cánh cổng hé mở */}
          {[-1, 1].map((s) => (
            <group key={`d${s}`} position={[(s * w) / 2, 0, 0]} rotation={[0, s * 0.5, 0]}>
              <mesh position={[(-s * w) / 4, 0.7, 0]} castShadow>
                <boxGeometry args={[w / 2 - 0.05, 1.2, 0.06]} />
                <meshStandardMaterial color={FEATURE_COLOR.gate} />
              </mesh>
            </group>
          ))}
          {(showLabels || selected) && <Label y={2.4} tone="strong">🚪 {f.label ?? 'Cổng'}</Label>}
        </group>
      );
    }
    case 'note':
      return (
        <group position={[x, 0, z]} onClick={stop(onSelect)}>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 1]} />
            <meshStandardMaterial color="#6d4c41" />
          </mesh>
          <mesh position={[0, 1.05, 0]} castShadow>
            <boxGeometry args={[0.6, 0.4, 0.05]} />
            <meshStandardMaterial color={hl ?? FEATURE_COLOR.note} />
          </mesh>
          {(showLabels || selected) && f.label && <Label y={1.6}>📝 {f.label}</Label>}
        </group>
      );
  }
}

function Rose({ p, selected, showLabels, onSelect }: {
  p: Plant; selected: boolean; showLabels: boolean; onSelect: () => void;
}) {
  const [hover, setHover] = useState(false);
  const flower = p.status === 'dead' ? '#5d4037' : p.flower_color ?? '#e0245e';
  const leaf = p.status === 'dead' ? '#6d5d4b' : p.status === 'dormant' ? '#8a9a6b' : '#3f7d3a';
  // vị trí 5 bông hoa quanh bụi
  const blooms = useMemo(() => Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2 + p.id;
    return [Math.cos(a) * 0.2, 0.78 + (i % 2) * 0.08, Math.sin(a) * 0.2] as const;
  }), [p.id]);

  return (
    <group
      position={[p.x + 0.5, 0.25, p.y + 0.5]}
      onClick={stop(onSelect)}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={() => setHover(false)}
    >
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.04, 0.5]} />
        <meshStandardMaterial color="#5b7f3a" />
      </mesh>
      <mesh position={[0, 0.6, 0]} castShadow>
        <sphereGeometry args={[0.28, 16, 12]} />
        <meshStandardMaterial color={leaf} roughness={0.9} />
      </mesh>
      {p.status !== 'dormant' && blooms.map((b, i) => (
        <mesh key={i} position={b} castShadow>
          <sphereGeometry args={[0.09, 12, 10]} />
          <meshStandardMaterial color={flower} />
        </mesh>
      ))}
      {/* vòng tình trạng ở gốc */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.32, selected ? 0.46 : 0.4, 32]} />
        <meshBasicMaterial color={selected ? '#1565c0' : STATUS_COLOR[p.status]} />
      </mesh>
      {(selected || hover || showLabels) && (
        <Label y={1.15} tone={selected ? 'strong' : 'default'}>
          {p.code ?? `#${p.id}`}{p.notes ? ' 📝' : ''}
        </Label>
      )}
    </group>
  );
}

export function Garden3D({ garden, selection, draft, showLabels, onSelect, onCell }: Props) {
  const { grid_cols: cols, grid_rows: rows } = garden;
  const isSel = (kind: 'plant' | 'feature', id: number) => selection?.kind === kind && selection.id === id;

  const clickGround = (e: ThreeEvent<MouseEvent>) => {
    // Bỏ qua thao tác kéo xoay camera
    if (e.delta > 4) return;
    e.stopPropagation();
    const x = Math.floor(e.point.x + cols / 2);
    const y = Math.floor(e.point.z + rows / 2);
    if (x >= 0 && y >= 0 && x < cols && y < rows) onCell(x, y);
  };

  return (
    <div className="map3d">
      <Canvas shadows camera={{ position: [0, rows * 1.25, rows * 1.45], fov: 45 }}>
        <color attach="background" args={['#e3f0fb']} />
        <hemisphereLight args={['#ffffff', '#7a9a5a', 0.9]} />
        <directionalLight position={[cols * 0.4, 18, rows * 0.3]} intensity={1.4} castShadow
          shadow-mapSize={[2048, 2048]} shadow-camera-left={-cols} shadow-camera-right={cols}
          shadow-camera-top={rows} shadow-camera-bottom={-rows} />

        <group position={[-cols / 2, 0, -rows / 2]}>
          {/* Mặt đất */}
          <mesh position={[cols / 2, -0.05, rows / 2]} receiveShadow onClick={clickGround}>
            <boxGeometry args={[cols, 0.1, rows]} />
            <meshStandardMaterial color="#9cc47e" />
          </mesh>
          <Grid position={[cols / 2, 0.001, rows / 2]} args={[cols, rows]} cellSize={1} sectionSize={5}
            cellColor="#7fa862" sectionColor="#5e8a45" cellThickness={0.6} sectionThickness={1} fadeDistance={200} />

          {/* Luống */}
          {garden.beds.map((b) => (
            <group key={b.id}>
              <mesh position={[b.x + b.w / 2, 0.12, b.y + b.h / 2]} receiveShadow castShadow onClick={clickGround}>
                <boxGeometry args={[b.w - 0.1, 0.24, b.h - 0.1]} />
                <meshStandardMaterial color="#7b5a3c" roughness={1} />
              </mesh>
              <group position={[b.x + 0.8, 0.3, b.y - 0.1]}><Label y={0.2}>{b.name}</Label></group>
            </group>
          ))}

          {garden.features.map((f) => (
            <FeatureMesh key={f.id} f={f} selected={isSel('feature', f.id)} showLabels={showLabels}
              onSelect={() => onSelect({ kind: 'feature', id: f.id })} />
          ))}

          {garden.plants.map((p) => (
            <Rose key={p.id} p={p} selected={isSel('plant', p.id)} showLabels={showLabels}
              onSelect={() => onSelect({ kind: 'plant', id: p.id })} />
          ))}

          {draft.map(([x, z], i) => (
            <mesh key={i} position={[x, 0.15, z]}>
              <sphereGeometry args={[0.15]} />
              <meshBasicMaterial color="#1565c0" />
            </mesh>
          ))}
        </group>

        <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.15} minDistance={4} maxDistance={60} />
      </Canvas>
      <p className="hint3d">Kéo để xoay · cuộn để phóng to · chuột phải để di chuyển</p>
    </div>
  );
}
