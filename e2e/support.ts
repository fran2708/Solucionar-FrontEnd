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

async function ok<T>(res: APIResponse): Promise<T> {
  expect(res.ok(), await res.text()).toBeTruthy()
  return res.json()
}

const bearer = async (request: APIRequestContext, email: string) => ({ Authorization: `Bearer ${await apiLogin(request, email)}` })

// Proveedor con un servicio publicado y horarios de 09 a 12 todos los días, creado por API.
export async function apiProviderWithService(request: APIRequestContext, title: string) {
  const email = uniqueEmail('provider')
  await apiRegister(request, email, 'Proveedor E2E')
  const headers = await bearer(request, email)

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

// Pago creado y sin completar: la reserva todavía no existe. Con `initiate` queda en `pending`, como al ir a la pasarela.
export async function apiPendingPayment(request: APIRequestContext, title: string, initiate = false) {
  const provider = await apiProviderWithService(request, title)
  const clientEmail = uniqueEmail('client')
  await apiRegister(request, clientEmail, 'Cliente E2E')
  const headers = await bearer(request, clientEmail)
  const when = new Date(Date.now() + 24 * 60 * 60 * 1000)
  when.setUTCHours(13, 0, 0, 0) // 10:00 en Argentina, dentro del horario del servicio
  const payment = await ok<{ id: number }>(await request.post(`${API_URL}/payments/`, {
    headers,
    data: { service_id: provider.serviceId, reservation_datetime: when.toISOString(), amount: 1000, gateway: 'MERCADOPAGO' },
  }))
  if (initiate) await ok(await request.post(`${API_URL}/payments/${payment.id}/initiate`, { headers }))
  return { provider, clientEmail, serviceId: provider.serviceId, paymentId: payment.id, headers }
}

// Reserva pendiente ya pagada (pago simulado), sobre un servicio nuevo, creada por API.
export async function apiPaidReservation(request: APIRequestContext, title: string) {
  const provider = await apiProviderWithService(request, title)
  const clientEmail = uniqueEmail('client')
  await apiRegister(request, clientEmail, 'Cliente E2E')
  const headers = await bearer(request, clientEmail)

  const when = new Date(Date.now() + 24 * 60 * 60 * 1000)
  when.setUTCHours(13, 0, 0, 0) // 10:00 en Argentina, dentro del horario del servicio
  const payment = await ok<{ id: number }>(await request.post(`${API_URL}/payments/`, {
    headers,
    data: { service_id: provider.serviceId, reservation_datetime: when.toISOString(), amount: 1000, gateway: 'MERCADOPAGO' },
  }))
  const paid = await ok<{ reservation_id: number }>(await request.post(`${API_URL}/payments/${payment.id}/complete`, { headers }))
  expect(paid.reservation_id).toBeTruthy()
  return { provider, clientEmail, serviceId: provider.serviceId, reservationId: paid.reservation_id }
}

export async function apiSetReservationStatus(request: APIRequestContext, email: string, reservationId: number, status: string) {
  return request.patch(`${API_URL}/reservations/${reservationId}/status`, { headers: await bearer(request, email), data: { status } })
}

// El proveedor acepta y resuelve la reserva (completar exige haberla aceptado).
export async function apiResolveReservation(request: APIRequestContext, providerEmail: string, reservationId: number) {
  const accepted = await apiSetReservationStatus(request, providerEmail, reservationId, 'confirmed')
  if (!accepted.ok()) return accepted
  return apiSetReservationStatus(request, providerEmail, reservationId, 'completed')
}

export async function apiCreateReview(request: APIRequestContext, email: string, reservationId: number, rating: number) {
  return request.post(`${API_URL}/reviews/`, { headers: await bearer(request, email), data: { reservation_id: reservationId, rating } })
}

// Abre "Mi cuenta" > "Mis reservas" y devuelve la tarjeta de la reserva del servicio indicado.
export async function openReservation(page: Page, title: string) {
  await page.goto('/account')
  await page.getByRole('button', { name: 'Mis reservas' }).click()
  const item = page.locator('.reservation-item', { hasText: title })
  await expect(item).toBeVisible()
  return item
}

export async function apiMyPayments(request: APIRequestContext, email: string) {
  const res = await request.get(`${API_URL}/payments/my-payments`, { headers: await bearer(request, email) })
  expect(res.ok()).toBeTruthy()
  return (await res.json()) as { reservation_id: number; status: string }[]
}
