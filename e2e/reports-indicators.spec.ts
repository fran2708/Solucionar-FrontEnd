import { test, expect, loginAs, apiLogin, apiRegister, uniqueEmail, apiPaidReservation, apiProviderWithService, apiResolveReservation } from './support'
import { ADMIN, API_URL } from './env'

const auth = async (request: Parameters<typeof apiLogin>[0], email: string, password?: string) => ({
  Authorization: `Bearer ${await apiLogin(request, email, password)}`,
})

async function apiFavorite(request: Parameters<typeof apiLogin>[0], email: string, serviceId: number) {
  const res = await request.put(`${API_URL}/favorites/${serviceId}`, { headers: await auth(request, email) })
  expect(res.ok(), await res.text()).toBeTruthy()
}

test('el panel del proveedor muestra ingresos y favoritos por servicio, y los guardados sin reservar', async ({ page, request }) => {
  const titulo = `Indicadores E2E ${Date.now()}`
  const { provider, clientEmail, serviceId, reservationId } = await apiPaidReservation(request, titulo)
  // el ingreso se libera al completar el trabajo (antes figura como retenido)
  expect((await apiResolveReservation(request, provider.email, reservationId)).ok()).toBeTruthy()

  // El cliente que reservó lo guarda (no cuenta como "sin reservar"); otro lo guarda sin reservar nunca.
  await apiFavorite(request, clientEmail, serviceId)
  const otro = uniqueEmail('guardador')
  await apiRegister(request, otro)
  await apiFavorite(request, otro, serviceId)

  await loginAs(page, request, provider.email)
  await page.goto('/')
  await page.getByRole('link', { name: 'Mi cuenta' }).click()
  await page.getByRole('button', { name: 'Panel proveedor' }).click()

  const insights = page.getByTestId('provider-insights')
  await expect(insights.getByRole('heading', { name: 'Ingresos por mes' })).toBeVisible()
  await expect(insights.getByRole('img', { name: 'Reservas por mes' })).toBeVisible()
  // Servicio | Reservas | Ingresos | Favoritos | Guardado sin reservar
  const fila = insights.getByRole('row', { name: new RegExp(titulo) })
  await expect(fila.getByRole('cell').nth(1)).toHaveText('1')
  await expect(fila.getByRole('cell').nth(2)).toContainText('900')
  await expect(fila.getByRole('cell').nth(3)).toHaveText('2')
  await expect(fila.getByRole('cell').nth(4)).toHaveText('1')
})

test('el dashboard del proveedor avisa cuando un servicio guardado nadie lo reservó', async ({ request }) => {
  const titulo = `Sin reservas E2E ${Date.now()}`
  const provider = await apiProviderWithService(request, titulo)
  const fan = uniqueEmail('fan')
  await apiRegister(request, fan)
  await apiFavorite(request, fan, provider.serviceId)

  const res = await request.get(`${API_URL}/providers/me/dashboard`, { headers: await auth(request, provider.email) })
  const dash = await res.json()
  const fila = dash.by_service.find((s: { service_id: number }) => s.service_id === provider.serviceId)
  expect(fila).toMatchObject({ reservations: 0, favorites: 1, saved_not_booked: 1, revenue: 0 })
  expect(dash.rates).toEqual({ completion: 0, cancellation: 0 })
})

test('el admin ve los nuevos indicadores en Reportes', async ({ page, request }) => {
  const provider = await apiProviderWithService(request, `Admin indicadores ${Date.now()}`)
  const fan = uniqueEmail('fan')
  await apiRegister(request, fan)
  await apiFavorite(request, fan, provider.serviceId)

  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/')
  await page.getByRole('link', { name: 'Admin' }).click()
  await page.getByRole('link', { name: 'Reportes' }).click()

  await expect(page.getByRole('heading', { name: 'Salud de las reservas y los pagos' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Pagos por situación' })).toBeVisible()
  // los porcentajes llevan coma decimal, no punto
  await expect(page.getByText(/^\d+(,\d)?%$/).first()).toBeVisible()
  await expect(page.getByText(/^\d+\.\d%$/)).toHaveCount(0)
  await expect(page.getByRole('img', { name: 'Reservas y comisiones por mes' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Categorías con más reservas' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Usuarios nuevos por mes' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Servicios activos sin reservas: \d+/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Guardados pero nunca reservados: [1-9]\d*/ })).toBeVisible()

  const summary = await (await request.get(`${API_URL}/reports/summary`, { headers: await auth(request, ADMIN.email, ADMIN.password) })).json()
  expect(summary.unbooked_services_total).toBeGreaterThanOrEqual(1)
  expect(summary.saved_never_booked_total).toBeGreaterThanOrEqual(1)
  expect(summary.payments_by_bucket.map((b: { label: string }) => b.label)).toEqual(['Cobrados', 'Devueltos', 'Sin terminar', 'Descartados'])
})
