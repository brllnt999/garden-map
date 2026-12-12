import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    // Đường dẫn gốc khi triển khai, vd /garden-map/ cho GitHub Pages
    base: env.VITE_BASE_PATH || '/',
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:4000',
        '/uploads': env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:4000',
      },
    },
  };
});
