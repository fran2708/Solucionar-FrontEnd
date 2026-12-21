import { test, expect, apiLogin, apiPaidReservation, apiResolveReservation, apiSetReservationStatus, apiCreateReview, loginAs } from './support'
import { API_URL } from './env'

type Req = Parameters<typeof apiLogin>[0]
type Aviso = { id: number; type: string; message: string; link: string | null; read: boolean }

async function avisos(request: Req, email: string): Promise<Aviso[]> {
  const headers = { Authorization: `Bearer ${await apiLogin(request, email)}` }
  const res = await request.get(`${API_URL}/notifications/`, { headers })
  expect(res.ok()).toBeTruthy()
  return res.json()
}

test('las reservas y reseñas generan avisos para la otra parte', async ({ request }) => {
  const titulo = `Servicio avisos ${Date.now()}`
  const r = await apiPaidReservation(request, titulo)

  // el proveedor se entera de la reserva nueva
  const nueva = (await avisos(request, r.provider.email)).find((n) => n.type === 'reserva_nueva')
  expect(nueva?.message).toContain(titulo)
  expect(nueva?.read).toBe(false)

  // el cliente se entera de que la reserva se resolvió
  await apiResolveReservation(request, r.provider.email, r.reservationId)
  expect((await avisos(request, r.clientEmail)).some((n) => n.type === 'reserva_estado' && n.message.includes('resuelta'))).toBe(true)

  // el proveedor se entera de la reseña; el cliente, de la respuesta
  await apiCreateReview(request, r.clientEmail, r.reservationId, 5)
  const resena = (await avisos(request, r.provider.email)).find((n) => n.type === 'resena_nueva')
  expect(resena?.message).toContain('5 estrellas')
  expect(resena?.link).toBe(`/services/${r.serviceId}`)

  const reviews = await (await request.get(`${API_URL}/reviews/service/${r.serviceId}`)).json()
  const headers = { Authorization: `Bearer ${await apiLogin(request, r.provider.email)}` }
  await request.post(`${API_URL}/reviews/${reviews[0].id}/reply`, { headers, data: { reply: 'Gracias' } })
  expect((await avisos(request, r.clientEmail)).some((n) => n.type === 'resena_respuesta')).toBe(true)
})

test('la cancelación avisa a la otra parte', async ({ request }) => {
  const r = await apiPaidReservation(request, `Servicio cancelación ${Date.now()}`)
  await apiSetReservationStatus(request, r.clientEmail, r.reservationId, 'cancelled_by_client')
  expect((await avisos(request, r.provider.email)).some((n) => n.type === 'reserva_estado' && n.message.includes('canceló'))).toBe(true)
})

test('la campanita muestra los avisos sin leer y se descuentan al abrirlos', async ({ page, request }) => {
  const titulo = `Servicio campana ${Date.now()}`
  const r = await apiPaidReservation(request, titulo)

  await loginAs(page, request, r.provider.email)
  await page.goto('/')
  const campana = page.getByRole('button', { name: /^Notificaciones \(1 sin leer\)$/ })
  await expect(campana).toBeVisible()

  await campana.click()
  const aviso = page.getByRole('button', { name: new RegExp(titulo) })
  await expect(aviso).toBeVisible()
  await aviso.click()
  await expect(page).toHaveURL(/\/account$/)
  await expect(page.getByRole('button', { name: 'Notificaciones', exact: true })).toBeVisible() // ya no hay sin leer

  await page.getByRole('button', { name: 'Notificaciones', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Marcar todas como leídas' })).toBeDisabled()
})

test('un usuario no puede leer ni marcar los avisos de otro', async ({ request }) => {
  const r = await apiPaidReservation(request, `Servicio privacidad ${Date.now()}`)
  const ajeno = (await avisos(request, r.provider.email))[0]
  const headers = { Authorization: `Bearer ${await apiLogin(request, r.clientEmail)}` }

  expect((await avisos(request, r.clientEmail)).some((n) => n.id === ajeno.id)).toBe(false)
  expect((await request.post(`${API_URL}/notifications/${ajeno.id}/read`, { headers })).status()).toBe(404)
  expect((await request.get(`${API_URL}/notifications/`)).status()).toBe(401)
})

test('marcar todas como leídas deja el contador en cero', async ({ request }) => {
  const r = await apiPaidReservation(request, `Servicio todas ${Date.now()}`)
  const headers = { Authorization: `Bearer ${await apiLogin(request, r.provider.email)}` }
  expect((await (await request.get(`${API_URL}/notifications/unread-count`, { headers })).json()).count).toBeGreaterThan(0)
  expect((await request.post(`${API_URL}/notifications/read-all`, { headers })).ok()).toBeTruthy()
  expect((await (await request.get(`${API_URL}/notifications/unread-count`, { headers })).json()).count).toBe(0)
})
