import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001,
    strictPort: true,
    open: false,
    proxy: {
      '/admin': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/students': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/courses': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/modules': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/registrations': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/payments': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
