import { test, expect, uniqueEmail, apiRegister, apiLogin, apiPendingPayment, loginAs } from './support'
import { API_URL } from './env'

test('el cliente deja un pago sin terminar, lo retoma desde Mis reservas y queda la reserva pendiente', async ({ page, request }) => {
  const title = `Servicio pago ${Date.now()}`
  const p = await apiPendingPayment(request, title, true)

  await loginAs(page, request, p.clientEmail)
  await page.goto('/my-bookings')
  const row = page.locator('.reservation-item', { hasText: title })
  await expect(page.getByRole('heading', { name: 'Pagos sin terminar' })).toBeVisible()
  await expect(row).toContainText('Pago sin terminar')

  await row.getByRole('link', { name: 'Continuar el pago' }).click()
  await expect(page).toHaveURL(new RegExp(`/payments/${p.paymentId}$`))
  await page.getByRole('button', { name: 'Marcar como pagado' }).click()

  await expect(page).toHaveURL(/\/my-bookings$/)
  await expect(page.locator('.reservation-item', { hasText: title })).toContainText('Pendiente')
  await expect(page.getByRole('heading', { name: 'Pagos sin terminar' })).toHaveCount(0)
})

test('Mis reservas y los pagos sin terminar se alcanzan desde el encabezado, sin escribir la URL', async ({ page, request }) => {
  const title = `Servicio encabezado ${Date.now()}`
  const p = await apiPendingPayment(request, title)

  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Mis reservas' })).toHaveCount(0)

  await loginAs(page, request, p.clientEmail)
  await page.goto('/services')
  const enlace = page.locator('.qf-nav').getByRole('link', { name: 'Mis reservas' })
  await expect(enlace).toBeVisible()
  await enlace.click()
  await expect(page).toHaveURL(/\/my-bookings$/)
  await expect(page.getByRole('heading', { name: 'Pagos sin terminar' })).toBeVisible()
  await expect(page.locator('.reservation-item', { hasText: title })).toContainText('Pago sin terminar')
})

test('el cliente descarta un pago sin terminar y ya no se puede pagar', async ({ page, request }) => {
  const title = `Servicio descartado ${Date.now()}`
  const p = await apiPendingPayment(request, title)

  await loginAs(page, request, p.clientEmail)
  await page.goto('/my-bookings')
  const row = page.locator('.reservation-item', { hasText: title })
  await row.getByRole('button', { name: 'Descartar' }).click()
  await expect(page.getByRole('heading', { name: 'Pagos sin terminar' })).toHaveCount(0)
  await expect(row).toHaveCount(0)

  // Si vuelve a la pantalla del pago descartado, no puede pagarlo
  await page.goto(`/payments/${p.paymentId}`)
  await expect(page.getByText('Descartaste este pago')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Marcar como pagado' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Ir a pagar' })).toHaveCount(0)

  // Tampoco por la API, y no se crea ninguna reserva
  for (const action of ['initiate', 'complete']) {
    const res = await request.post(`${API_URL}/payments/${p.paymentId}/${action}`, { headers: p.headers })
    expect(res.status(), action).toBe(400)
  }
  const reservations = await request.get(`${API_URL}/reservations/my-reservations`, { headers: p.headers })
  expect(reservations.ok()).toBeTruthy()
  expect(await reservations.json()).toEqual([])
})

test('reglas de descartar un pago: solo el dueño, solo si no se completó y es idempotente', async ({ request }) => {
  const p = await apiPendingPayment(request, `Servicio reglas ${Date.now()}`)
  const cancel = (headers: Record<string, string>, id = p.paymentId) =>
    request.post(`${API_URL}/payments/${id}/cancel`, { headers })

  // Otro usuario no puede descartarlo
  const otherEmail = uniqueEmail('client')
  await apiRegister(request, otherEmail)
  const other = { Authorization: `Bearer ${await apiLogin(request, otherEmail)}` }
  expect((await cancel(other)).status()).toBe(403)
  expect((await cancel(p.headers, 999999999)).status()).toBe(404)

  // El dueño lo descarta, y repetirlo no falla
  const first = await cancel(p.headers)
  expect(first.status()).toBe(200)
  expect((await first.json()).status).toBe('cancelled')
  expect((await cancel(p.headers)).status()).toBe(200)

  // Un pago completado (con reserva) ya no se puede descartar
  const paid = await apiPendingPayment(request, `Servicio pagado ${Date.now()}`)
  expect((await request.post(`${API_URL}/payments/${paid.paymentId}/complete`, { headers: paid.headers })).ok()).toBeTruthy()
  const late = await cancel(paid.headers, paid.paymentId)
  expect(late.status()).toBe(400)
})
