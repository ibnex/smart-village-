import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'query-i18n': ['@tanstack/react-query', 'axios', 'i18next', 'react-i18next', 'socket.io-client'],
          'charts-vendor': ['recharts'],
          'forms-icons': ['react-hook-form', '@hookform/resolvers', 'zod', 'lucide-react']
        }
      }
    }
  }
});
