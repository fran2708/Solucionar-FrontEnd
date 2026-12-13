import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { ADMIN, BACKEND_DIR, VENV_PYTHON } from './env'

// Corre después de que los webServer están arriba (las migraciones ya se aplicaron).
export default function globalSetup() {
  execFileSync(path.join(BACKEND_DIR, VENV_PYTHON), [path.join(import.meta.dirname, 'seed_admin.py')], {
    cwd: BACKEND_DIR,
    stdio: 'inherit',
    env: {
      ...process.env,
      DATABASE_URL: process.env.E2E_DATABASE_URL,
      PYTHONPATH: BACKEND_DIR,
      E2E_ADMIN_EMAIL: ADMIN.email,
      E2E_ADMIN_PASSWORD: ADMIN.password,
    },
  })
}
