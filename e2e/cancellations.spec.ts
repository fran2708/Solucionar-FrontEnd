import { test, expect, apiMyPayments, apiPaidReservation, apiResolveReservation, apiSetReservationStatus, loginAs, openReservation } from './support'

test('el cliente cancela una reserva pendiente y el proveedor ya no puede gestionarla', async ({ page, request }) => {
  const title = `Servicio E2E ${Date.now()}`
  const r = await apiPaidReservation(request, title)

  await loginAs(page, request, r.clientEmail)
  const item = await openReservation(page, title)
  await expect(item).toContainText('Pendiente')
  await item.getByRole('button', { name: 'Cancelar' }).click()
  const dialogo = page.getByRole('dialog')
  await expect(dialogo).toContainText('se te devolverá el pago')
  await dialogo.getByRole('button', { name: 'Volver' }).click() // arrepentirse no cancela nada
  await expect(dialogo).toBeHidden()
  await expect(item.locator('.chip')).toHaveText('Pendiente')
  await item.getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar reserva' }).click()
  await expect(item.locator('.chip')).toHaveText('Cancelada por vos')
  await expect(item.getByRole('button')).toHaveCount(0) // ni cancelar ni reseñar
  // el cliente cancela antes de que el proveedor acepte: se devuelve el pago y se le avisa
  expect((await apiMyPayments(request, r.clientEmail)).find((p) => p.reservation_id === r.reservationId)?.status).toBe('refunded')
  await page.getByRole('button', { name: /^Notificaciones/ }).click()
  await expect(page.getByRole('button', { name: new RegExp(`Cancelaste tu reserva de .${title}. y se devolvió el pago`) })).toBeVisible()

  // El proveedor ve quién canceló desde su punto de vista
  await loginAs(page, request, r.provider.email)
  const incoming = await openReservation(page, title)
  await expect(incoming.locator('.chip')).toHaveText('Cancelada por el cliente')
  await expect(incoming.getByRole('button', { name: 'Marcar resuelta' })).toHaveCount(0)
  await expect(incoming.getByRole('button', { name: 'Cancelar' })).toHaveCount(0)
})

test('el proveedor rechaza una reserva pendiente y el cliente la ve cancelada', async ({ page, request }) => {
  const title = `Servicio E2E ${Date.now()}`
  const r = await apiPaidReservation(request, title)

  await loginAs(page, request, r.provider.email)
  const incoming = await openReservation(page, title)
  await expect(incoming).toContainText('Pendiente')
  await incoming.getByRole('button', { name: 'Rechazar' }).click()
  await page.getByRole('button', { name: 'Confirmar' }).click()
  await expect(incoming.locator('.chip')).toHaveText('Cancelada por vos')
  await expect(incoming.getByRole('button')).toHaveCount(0)

  await loginAs(page, request, r.clientEmail)
  const item = await openReservation(page, title)
  await expect(item.locator('.chip')).toHaveText('Cancelada por proveedor')
  await expect(item.getByRole('button')).toHaveCount(0) // ni cancelar ni reseñar
})

test('una reserva completada no se puede cancelar', async ({ page, request }) => {
  const title = `Servicio E2E ${Date.now()}`
  const r = await apiPaidReservation(request, title)
  expect((await apiResolveReservation(request, r.provider.email, r.reservationId)).ok()).toBeTruthy()

  await loginAs(page, request, r.clientEmail)
  const item = await openReservation(page, title)
  await expect(item).toContainText('Completada')
  await expect(item.getByRole('button', { name: 'Cancelar' })).toHaveCount(0)

  // El backend también lo rechaza, para el cliente y para el proveedor
  for (const [email, status] of [[r.clientEmail, 'cancelled_by_client'], [r.provider.email, 'cancelled_by_provider']]) {
    const res = await apiSetReservationStatus(request, email, r.reservationId, status)
    expect(res.status()).toBe(400)
    expect(await res.text()).toContain('ya fue finalizada')
  }
})

test('nadie más puede cancelar una reserva ajena', async ({ request }) => {
  const r = await apiPaidReservation(request, `Servicio E2E ${Date.now()}`)
  const other = await apiPaidReservation(request, `Servicio E2E otro ${Date.now()}`)

  // Otro cliente no puede cancelarla como cliente, y otro proveedor no puede cancelarla como proveedor
  expect((await apiSetReservationStatus(request, other.clientEmail, r.reservationId, 'cancelled_by_client')).status()).toBe(403)
  expect((await apiSetReservationStatus(request, other.provider.email, r.reservationId, 'cancelled_by_provider')).status()).toBe(403)
})

test('el cliente cancela una reserva ya aceptada: se le avisa que no se devuelve el pago y no se devuelve', async ({ page, request }) => {
  const title = `Servicio cancelar aceptada ${Date.now()}`
  const r = await apiPaidReservation(request, title)
  expect((await apiSetReservationStatus(request, r.provider.email, r.reservationId, 'confirmed')).ok()).toBeTruthy()

  await loginAs(page, request, r.clientEmail)
  const item = await openReservation(page, title)
  await item.getByRole('button', { name: 'Cancelar' }).click()
  const dialogo = page.getByRole('dialog')
  await expect(dialogo).toContainText('no se devuelve el pago')
  await dialogo.getByRole('button', { name: 'Cancelar reserva' }).click()
  await expect(item.locator('.chip')).toHaveText('Cancelada por vos')
  expect((await apiMyPayments(request, r.clientEmail)).find((p) => p.reservation_id === r.reservationId)?.status).toBe('completed')
  // solo tiene el aviso de que el proveedor aceptó; no hay aviso de devolución
  await page.getByRole('button', { name: /^Notificaciones/ }).click()
  await expect(page.getByRole('button', { name: /aceptó tu reserva/ })).toBeVisible()
  await expect(page.getByText(/Cancelaste tu reserva/)).toHaveCount(0)
})
