// Configuración compartida de los tests E2E (sin imports de Playwright: la usa también playwright.config.ts).
import path from 'node:path'
import dotenv from 'dotenv'

const ROOT = path.resolve(import.meta.dirname, '..')
dotenv.config({ path: path.join(ROOT, '.env.e2e.local'), quiet: true })

// Puertos propios para no chocar con (ni reutilizar) un `npm run dev` o backend que ya estén corriendo.
export const FRONT_PORT = 5174
export const API_PORT = 8001
export const FRONT_URL = `http://localhost:${FRONT_PORT}`
export const API_URL = `http://127.0.0.1:${API_PORT}`

export const BACKEND_DIR = path.resolve(ROOT, process.env.E2E_BACKEND_DIR ?? '../Solucionar-BackEnd')
// Relativo a BACKEND_DIR
export const VENV_PYTHON = process.platform === 'win32'
  ? path.join('venv', 'Scripts', 'python.exe')
  : path.join('venv', 'bin', 'python')

// Usuario admin que global-setup crea en la base de test (solo existe ahí).
export const ADMIN = { email: 'e2e-admin@example.test', password: 'E2e-Admin-123' }
export const PASSWORD = 'E2e-Pass-123'
export const VALID_CUIT = '20123456786' // dígito verificador válido (módulo 11)
