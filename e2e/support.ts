import { test as base, expect, type APIRequestContext, type APIResponse, type Page } from '@playwright/test'
import { API_URL, FRONT_URL, PASSWORD, VALID_CUIT } from './env'

const ALLOWED_ORIGINS = new Set([new URL(FRONT_URL).origin, new URL(API_URL).origin])

// Corta todo request que no vaya al front o a la API de test: si algo quedara mal configurado,
// el test falla en vez de tocar el backend real (o servicios externos como Crisp).
export const test = base.extend({
  // (el callback se llama `provide` y no `use` para que eslint no lo confunda con un hook de React)
  context: async ({ context }, provide) => {
    await context.route((url) => !ALLOWED_ORIGINS.has(url.origin), (route) => route.abort())
    await provide(context)
  },
})
export { expect }

export function uniqueEmail(prefix: string) {
  return `e2e-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.test`
}

// Los <label> del proyecto no están asociados a sus inputs: se busca el campo por el texto del label de su fila.
export function field(page: Page, label: string) {
  const exact = new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)
  return page
    .locator('.form-row, .form-field')
    .filter({ has: page.locator('.label', { hasText: exact }) })
    .locator('input, select, textarea')
    .first()
}

export async function apiRegister(request: APIRequestContext, email: string, fullName = 'Usuario E2E') {
  const res = await request.post(`${API_URL}/auth/register`, { data: { full_name: fullName, email, password: PASSWORD } })
  expect(res.status(), await res.text()).toBe(201)
}

export async function apiLogin(request: APIRequestContext, email: string, password = PASSWORD): Promise<string> {
  const res = await request.post(`${API_URL}/auth/login`, { form: { username: email, password } })
  expect(res.ok(), await res.text()).toBeTruthy()
  return (await res.json()).access_token
}

// Inicia sesión sin pasar por el formulario (el login por UI se prueba en auth.spec.ts).
export async function loginAs(page: Page, request: APIRequestContext, email: string, password = PASSWORD) {
  const token = await apiLogin(request, email, password)
  await page.goto('/')
  await page.evaluate((t) => localStorage.setItem('access_token', t), token)
}

// Proveedor con un servicio publicado y horarios de 09 a 12 todos los días, creado por API.
export async function apiProviderWithService(request: APIRequestContext, title: string) {
  const email = uniqueEmail('provider')
  await apiRegister(request, email, 'Proveedor E2E')
  const headers = { Authorization: `Bearer ${await apiLogin(request, email)}` }

  const ok = async <T>(res: APIResponse): Promise<T> => {
    expect(res.ok(), await res.text()).toBeTruthy()
    return res.json()
  }

  await ok(await request.put(`${API_URL}/providers/me`, {
    headers,
    data: { legal_name: 'Proveedor E2E SRL', cuit_or_cuil: VALID_CUIT, tax_status: 'MONOTRIBUTO', has_invoice: true, bank_alias: 'proveedor.e2e' },
  }))
  const categories = await ok<{ id: number }[]>(await request.get(`${API_URL}/services/categorias`))
  expect(categories.length, 'la base de test no tiene categorías').toBeGreaterThan(0)
  const service = await ok<{ id: number }>(await request.post(`${API_URL}/services`, {
    headers,
    data: { category_id: categories[0].id, title, description: 'Servicio creado por los tests E2E', price: 1000 },
  }))
  await ok(await request.post(`${API_URL}/services/${service.id}/horarios`, {
    headers,
    data: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, time_from: '09:00', time_to: '12:00' })),
  }))
  return { email, serviceId: service.id }
}
