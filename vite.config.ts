import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Served from https://mipolash-prog.github.io/polash-os-app/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/polash-os-app/',
  preview: {
    port: 5173,
    host: '0.0.0.0',
    allowedHosts: true,
  },
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
