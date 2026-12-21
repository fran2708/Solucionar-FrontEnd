import { test, expect, loginAs, apiLogin, apiPaidReservation, apiSetReservationStatus } from './support'
import { API_URL } from './env'

// Cada reserva paga 1000 con comisión del 10 %: al proveedor le quedan 900, pero recién cuando se libera el pago
// (trabajo completado, o reserva aceptada que cancela el cliente). Hasta entonces el dinero figura como retenido.
async function revenue(request: Parameters<typeof apiLogin>[0], email: string) {
  const res = await request.get(`${API_URL}/providers/me/dashboard`, { headers: { Authorization: `Bearer ${await apiLogin(request, email)}` } })
  expect(res.ok(), await res.text()).toBeTruthy()
  const { revenue } = await res.json()
  return { total: revenue.total as number, held: revenue.held as number }
}

test('el panel del proveedor retiene el pago hasta que completa el trabajo', async ({ page, request }) => {
  const { provider, reservationId } = await apiPaidReservation(request, `Ingresos E2E ${Date.now()}`)

  await loginAs(page, request, provider.email)
  await page.goto('/provider')
  await expect(page.getByText(/Total:\s*\$\s*0,00/)).toBeVisible()
  await expect(page.getByText(/Retenido:\s*\$\s*900,00/)).toBeVisible()

  expect((await apiSetReservationStatus(request, provider.email, reservationId, 'confirmed')).ok()).toBeTruthy()
  await page.reload()
  await expect(page.getByText(/Total:\s*\$\s*0,00/)).toBeVisible()
  await expect(page.getByText(/Retenido:\s*\$\s*900,00/)).toBeVisible()

  expect((await apiSetReservationStatus(request, provider.email, reservationId, 'completed')).ok()).toBeTruthy()
  await page.reload()
  await expect(page.getByText(/Total:\s*\$\s*900,00/)).toBeVisible()
  await expect(page.getByText(/Retenido:\s*\$\s*0,00/)).toBeVisible()
})

test('si el cliente cancela una reserva ya aceptada, el proveedor recibe el importe menos la comisión', async ({ page, request }) => {
  const { provider, clientEmail, reservationId } = await apiPaidReservation(request, `Cancela aceptada E2E ${Date.now()}`)
  expect((await apiSetReservationStatus(request, provider.email, reservationId, 'confirmed')).ok()).toBeTruthy()
  expect(await revenue(request, provider.email)).toEqual({ total: 0, held: 900 })

  expect((await apiSetReservationStatus(request, clientEmail, reservationId, 'cancelled_by_client')).ok()).toBeTruthy()
  expect(await revenue(request, provider.email)).toEqual({ total: 900, held: 0 })

  await loginAs(page, request, provider.email)
  await page.goto('/provider')
  await expect(page.getByText(/Total:\s*\$\s*900,00/)).toBeVisible()
})

test('si se devuelve el pago (cliente cancela pendiente o proveedor rechaza) no hay ingreso ni retenido', async ({ request }) => {
  const pendiente = await apiPaidReservation(request, `Cancela pendiente E2E ${Date.now()}`)
  expect((await apiSetReservationStatus(request, pendiente.clientEmail, pendiente.reservationId, 'cancelled_by_client')).ok()).toBeTruthy()
  expect(await revenue(request, pendiente.provider.email)).toEqual({ total: 0, held: 0 })

  const rechazada = await apiPaidReservation(request, `Rechaza E2E ${Date.now()}`)
  expect((await apiSetReservationStatus(request, rechazada.provider.email, rechazada.reservationId, 'cancelled_by_provider')).ok()).toBeTruthy()
  expect(await revenue(request, rechazada.provider.email)).toEqual({ total: 0, held: 0 })
})
