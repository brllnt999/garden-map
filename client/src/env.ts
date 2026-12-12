// Biến môi trường phía giao diện (khai báo kiểu + giá trị mặc định).
interface ImportMetaEnv {
  readonly VITE_APP_TITLE?: string;
  readonly VITE_API_URL?: string;
}

const e = import.meta.env as unknown as ImportMetaEnv;

export const env = {
  appTitle: e.VITE_APP_TITLE || 'Sơ đồ vườn hồng',
  apiUrl: (e.VITE_API_URL || '/api').replace(/\/$/, ''),
};
