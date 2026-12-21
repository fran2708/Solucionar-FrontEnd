import { test, expect, apiLogin, apiPaidReservation, apiSetReservationStatus, loginAs, openReservation } from './support'
import { API_URL } from './env'

async function pagosDelCliente(request: Parameters<typeof apiLogin>[0], email: string) {
  const headers = { Authorization: `Bearer ${await apiLogin(request, email)}` }
  const res = await request.get(`${API_URL}/payments/my-payments`, { headers })
  expect(res.ok()).toBeTruthy()
  return (await res.json()) as { reservation_id: number; status: string }[]
}

test('el proveedor acepta una reserva pendiente y el cliente la ve confirmada', async ({ page, request }) => {
  const title = `Servicio aceptar ${Date.now()}`
  const r = await apiPaidReservation(request, title)

  await loginAs(page, request, r.provider.email)
  const incoming = await openReservation(page, title)
  await expect(incoming).toContainText('Pendiente')
  await incoming.getByRole('button', { name: 'Aceptar' }).click()
  await expect(incoming.locator('.chip')).toHaveText('Confirmada')
  await expect(incoming.getByRole('button', { name: 'Marcar resuelta' })).toBeVisible()

  await loginAs(page, request, r.clientEmail)
  const item = await openReservation(page, title)
  await expect(item.locator('.chip')).toHaveText('Confirmada')
  await expect(item.getByRole('button', { name: 'Cancelar' })).toBeVisible()
})

test('el proveedor rechaza con un motivo, el cliente lo ve y el pago se devuelve', async ({ page, request }) => {
  const title = `Servicio rechazar ${Date.now()}`
  const r = await apiPaidReservation(request, title)
  expect((await pagosDelCliente(request, r.clientEmail)).find((p) => p.reservation_id === r.reservationId)?.status).toBe('completed')

  await loginAs(page, request, r.provider.email)
  const incoming = await openReservation(page, title)
  await incoming.getByRole('button', { name: 'Rechazar' }).click()
  await page.getByRole('textbox', { name: 'Motivo (opcional, lo ve el cliente)' }).fill('No llego ese día')
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await expect(incoming.locator('.chip')).toHaveText('Cancelada por vos')

  await loginAs(page, request, r.clientEmail)
  const item = await openReservation(page, title)
  await expect(item.locator('.chip')).toHaveText('Cancelada por proveedor')
  await expect(item).toContainText('se devolvió el pago')
  await expect(item).toContainText('Motivo: No llego ese día')
  expect((await pagosDelCliente(request, r.clientEmail)).find((p) => p.reservation_id === r.reservationId)?.status).toBe('refunded')
})

test('rechazar sin motivo es válido y el motivo solo se guarda al rechazar', async ({ page, request }) => {
  const title = `Servicio sin motivo ${Date.now()}`
  const r = await apiPaidReservation(request, title)
  // aceptar con un motivo no lo guarda
  const aceptada = await request.patch(`${API_URL}/reservations/${r.reservationId}/status`, {
    headers: { Authorization: `Bearer ${await apiLogin(request, r.provider.email)}` },
    data: { status: 'confirmed', reason: 'no debería guardarse' },
  })
  expect((await aceptada.json()).rejection_reason).toBeNull()

  // el proveedor cancela una reserva ya aceptada, sin motivo: también devuelve el pago
  await loginAs(page, request, r.provider.email)
  const incoming = await openReservation(page, title)
  await incoming.getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await expect(incoming.locator('.chip')).toHaveText('Cancelada por vos')
  await expect(incoming).not.toContainText('Motivo')
  expect((await pagosDelCliente(request, r.clientEmail)).find((p) => p.reservation_id === r.reservationId)?.status).toBe('refunded')
  expect((await apiSetReservationStatus(request, r.provider.email, r.reservationId, 'confirmed')).status()).toBe(400)
})
