import { test, expect, uniqueEmail, apiRegister, apiProviderWithService, loginAs } from './support'

test('el cliente reserva y paga, y el proveedor la marca resuelta', async ({ page, request }) => {
  const title = `Servicio E2E ${Date.now()}`
  const provider = await apiProviderWithService(request, title)
  const clientEmail = uniqueEmail('client')
  await apiRegister(request, clientEmail, 'Cliente E2E')

  // Cliente: elige horario, crea el pago y lo simula como pagado
  await loginAs(page, request, clientEmail)
  await page.goto(`/services/${provider.serviceId}`)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await page.locator('.slot-button').first().click()
  await page.locator('#booking-notes').fill('Reserva creada por E2E')
  await page.getByRole('button', { name: 'Confirmar reserva' }).click()

  await expect(page).toHaveURL(/\/payments\/new\?/)
  await page.getByRole('button', { name: 'Crear pago e ir a pasarela' }).click()
  await expect(page).toHaveURL(/\/payments\/\d+$/)
  await page.getByRole('button', { name: 'Marcar como pagado' }).click()

  await expect(page).toHaveURL(/\/my-bookings$/)
  await expect(page.locator('.reservation-item', { hasText: title })).toContainText('Pendiente')

  // Proveedor: ve la reserva recibida y la marca como resuelta
  await loginAs(page, request, provider.email)
  await page.goto('/account')
  await page.getByRole('button', { name: 'Mis reservas' }).click()
  const incoming = page.locator('.reservation-item', { hasText: title })
  await incoming.getByRole('button', { name: 'Marcar resuelta' }).click()
  await expect(incoming).toContainText('Completada')
})
