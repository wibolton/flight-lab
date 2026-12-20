import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative asset paths + hash routing let the build run from any GitHub Pages sub-path.
  base: './',
  plugins: [react(), tailwindcss()],
});
