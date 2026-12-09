import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from '@playwright/test';

const backendPort = 4871;
const localPython = resolve('../backend/.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const python = process.env.LOKALENS_PYTHON || (existsSync(localPython) ? localPython : 'python');

export default defineConfig({
  testDir: './test',
  outputDir: './test-results/browser',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: process.env.LOKALENS_BROWSER || undefined,
    viewport: { width: 390, height: 844 },
  },
  webServer: [
    {
      command: `"${python}" test/serve_api.py ${backendPort}`,
      url: `http://127.0.0.1:${backendPort}/api/v1/health`,
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
      env: { LOKALENS_API_PROXY_TARGET: `http://127.0.0.1:${backendPort}`, VITE_API_ORIGIN: '' },
    },
  ],
});
