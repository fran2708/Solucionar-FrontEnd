import { test, expect, uniqueEmail, apiRegister, apiLogin, apiPaidReservation, apiProviderWithService, apiSetReservationStatus, apiCreateReview, loginAs, openReservation } from './support'
import { API_URL } from './env'

// Reserva completada con reseña; devuelve lo necesario para responderla.
async function reseñaCompletada(request: Parameters<typeof apiLogin>[0], title: string) {
  const r = await apiPaidReservation(request, title)
  expect((await apiSetReservationStatus(request, r.provider.email, r.reservationId, 'completed')).ok()).toBeTruthy()
  expect((await apiCreateReview(request, r.clientEmail, r.reservationId, 4)).status()).toBe(201)
  const reviews = await (await request.get(`${API_URL}/reviews/service/${r.serviceId}`)).json()
  return { ...r, reviewId: reviews[0].id as number }
}

const auth = async (request: Parameters<typeof apiLogin>[0], email: string) => ({ Authorization: `Bearer ${await apiLogin(request, email)}` })

test('el proveedor responde una reseña y el cliente ve la respuesta', async ({ page, request }) => {
  const title = `Servicio respuesta ${Date.now()}`
  const r = await reseñaCompletada(request, title)
  const texto = `Gracias por confiar en nosotros ${Date.now()}`

  await loginAs(page, request, r.provider.email)
  await page.goto(`/services/${r.serviceId}`)
  const reseña = page.locator('.service-review-item')
  await reseña.getByRole('button', { name: 'Responder' }).click()
  await reseña.getByPlaceholder('Escribí tu respuesta').fill(texto)
  await reseña.getByRole('button', { name: 'Enviar respuesta' }).click()
  await expect(reseña).toContainText(texto)
  await expect(reseña.getByRole('button', { name: 'Responder' })).toHaveCount(0)

  await loginAs(page, request, r.clientEmail)
  const item = await openReservation(page, title)
  await expect(item).toContainText('Respuesta del proveedor')
  await expect(item).toContainText(texto)
})

test('solo el proveedor del servicio puede responder, una sola vez y con texto', async ({ request }) => {
  const r = await reseñaCompletada(request, 'Servicio reglas respuesta')
  const url = `${API_URL}/reviews/${r.reviewId}/reply`

  expect((await request.post(url, { headers: await auth(request, r.clientEmail), data: { reply: 'hola' } })).status()).toBe(403)
  const otro = await apiProviderWithService(request, 'Otro proveedor')
  expect((await request.post(url, { headers: await auth(request, otro.email), data: { reply: 'hola' } })).status()).toBe(403)

  const headers = await auth(request, r.provider.email)
  expect((await request.post(url, { headers, data: { reply: '' } })).status()).toBe(422)
  expect((await request.post(url, { headers, data: { reply: '   ' } })).status()).toBe(400)
  expect((await request.post(url, { headers, data: { reply: 'Gracias' } })).status()).toBe(200)
  expect((await request.post(url, { headers, data: { reply: 'Otra vez' } })).status()).toBe(400)
  expect((await request.post(`${API_URL}/reviews/999999999/reply`, { headers, data: { reply: 'x' } })).status()).toBe(404)
})

test('un usuario sin sesión no puede responder reseñas', async ({ request }) => {
  const email = uniqueEmail('anon')
  await apiRegister(request, email)
  const res = await request.post(`${API_URL}/reviews/1/reply`, { data: { reply: 'x' } })
  expect(res.status()).toBe(401)
})
