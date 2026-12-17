import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Относительные пути: сборку можно открыть с любого адреса (Netlify, подпапка)
  base: './',
  server: { port: 5173, open: false },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
