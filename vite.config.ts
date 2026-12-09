import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const proxy = {
  '/api/v1': process.env.LOKALENS_API_PROXY_TARGET || 'http://127.0.0.1:8000',
};

export default defineConfig({
  plugins: [tailwindcss()],
  server: { proxy, fs: { allow: [fileURLToPath(new URL('.', import.meta.url))] } },
  preview: { proxy },
});
