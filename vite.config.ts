import { resolve } from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        sql: resolve(__dirname, 'sql/index.html'),
        redis: resolve(__dirname, 'redis/index.html'),
        mongodb: resolve(__dirname, 'mongodb/index.html'),
        nosql: resolve(__dirname, 'nosql/index.html'),
        graph: resolve(__dirname, 'graph/index.html'),
        search: resolve(__dirname, 'search/index.html'),
      },
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'three-vendor': ['three'],
        },
      },
    },
  },
  server: {
    port: 5173,
  },
});
