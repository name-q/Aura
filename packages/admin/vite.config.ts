import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  base: '/admin/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  css: {
    preprocessorOptions: {
      less: {
        javascriptEnabled: true,
        modifyVars: {
          // Ant Design 主题定制
          'primary-color': '#111111',
          'border-radius-base': '8px',
          'font-family': "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        },
      },
    },
  },
  server: {
    port: 5677,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3080',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', () => {});
        },
      },
      '/uploads': {
        target: 'http://localhost:3080',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', () => {});
        },
      },
    },
  },
});
