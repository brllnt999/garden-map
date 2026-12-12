// Màu và nhãn dùng chung cho sơ đồ 2D và 3D.
import type { FeatureType, PlantStatus } from './api';

export const STATUS_LABEL: Record<PlantStatus, string> = {
  healthy: 'Khoẻ', sick: 'Bệnh', dormant: 'Ngủ đông', dead: 'Chết',
};

export const STATUS_COLOR: Record<PlantStatus, string> = {
  healthy: '#2e7d32', sick: '#e65100', dormant: '#757575', dead: '#212121',
};

export const FEATURE_LABEL: Record<FeatureType, string> = {
  gate: '🚪 Cổng vào', ditch: '💧 Mương nước', path: '🟫 Lối đi', note: '📝 Ghi chú',
};

export const FEATURE_COLOR: Record<FeatureType, string> = {
  gate: '#8d6e63', ditch: '#4fa3d9', path: '#d7c4a3', note: '#f9a825',
};

/** Chọn được nét vẽ dạng đường (nhiều điểm) hay một điểm. */
export const isLine = (t: FeatureType) => t === 'ditch' || t === 'path';
