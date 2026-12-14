import { test, expect, loginAs, apiPaidReservation, apiSetReservationStatus } from './support'

// Cada reserva paga 1000 con comisión del 10 %: al proveedor le quedan 900.
test('el panel del proveedor muestra sus ingresos netos y descuenta las reservas canceladas', async ({ page, request }) => {
  const { provider, reservationId } = await apiPaidReservation(request, `Ingresos E2E ${Date.now()}`)

  await loginAs(page, request, provider.email)
  await page.goto('/provider')
  await expect(page.getByText(/Total:\s*\$\s*900,00/)).toBeVisible()

  const cancel = await apiSetReservationStatus(request, provider.email, reservationId, 'cancelled_by_provider')
  expect(cancel.ok()).toBeTruthy()
  await page.reload()
  await expect(page.getByText(/Total:\s*\$\s*0,00/)).toBeVisible()
})
