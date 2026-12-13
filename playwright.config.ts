import fs from 'node:fs'
import path from 'node:path'
import dotenv from 'dotenv'
import { defineConfig, devices } from '@playwright/test'
import { API_PORT, API_URL, BACKEND_DIR, FRONT_PORT, FRONT_URL, VENV_PYTHON } from './e2e/env'

// Los tests crean usuarios, servicios, reservas y pagos: nunca deben correr contra la base real.
const dbUrl = process.env.E2E_DATABASE_URL
if (!dbUrl) {
  throw new Error('Falta E2E_DATABASE_URL. Copiá .env.e2e.example a .env.e2e.local y poné la URL de una base de TEST.')
}
const backendEnvFile = path.join(BACKEND_DIR, '.env')
if (fs.existsSync(backendEnvFile) && dotenv.parse(fs.readFileSync(backendEnvFile)).DATABASE_URL === dbUrl) {
  throw new Error('E2E_DATABASE_URL apunta a la misma base que el backend (.env). Usá una base o branch de test.')
}

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: FRONT_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: [
    {
      // Backend con la base de test: aplica migraciones y levanta la API.
      command: `${VENV_PYTHON} -m alembic upgrade head && ${VENV_PYTHON} -m uvicorn main:app --host 127.0.0.1 --port ${API_PORT}`,
      cwd: BACKEND_DIR,
      env: { DATABASE_URL: dbUrl },
      url: `${API_URL}/`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      // Frontend apuntando al backend de test (VITE_API_URL del entorno tiene prioridad sobre .env).
      command: `npm run dev -- --port ${FRONT_PORT} --strictPort`,
      env: { VITE_API_URL: API_URL },
      url: FRONT_URL,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})
