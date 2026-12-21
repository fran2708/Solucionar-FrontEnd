import { test, expect, uniqueEmail, apiRegister, apiPaidReservation, apiProviderWithService, apiResolveReservation, apiSetReservationStatus, apiCreateReview } from './support'

// Caminos de PATCH /reservations/{id}/status que no cubren los otros specs (camino básico del anexo de pruebas),
// y valores límite de la calificación de una reseña.

test('cambiar el estado de una reserva inexistente da 404', async ({ request }) => {
  const email = uniqueEmail('inexistente')
  await apiRegister(request, email)
  const res = await apiSetReservationStatus(request, email, 999999999, 'cancelled_by_client')
  expect(res.status()).toBe(404)
})

test('un cliente no puede marcar una reserva como completada', async ({ request }) => {
  const { clientEmail, reservationId } = await apiPaidReservation(request, 'Servicio regla cliente')
  const res = await apiSetReservationStatus(request, clientEmail, reservationId, 'completed')
  expect(res.status()).toBe(403)
  expect(await res.text()).toContain('Solo el proveedor')
})

test('un proveedor ajeno no puede completar la reserva', async ({ request }) => {
  const { reservationId } = await apiPaidReservation(request, 'Servicio regla ajeno')
  const otro = await apiProviderWithService(request, 'Otro servicio')
  const res = await apiSetReservationStatus(request, otro.email, reservationId, 'completed')
  expect(res.status()).toBe(403)
  expect(await res.text()).toContain('No tienes permisos')
})

test('el estado pending no se puede asignar', async ({ request }) => {
  const { provider, reservationId } = await apiPaidReservation(request, 'Servicio regla estado')
  const res = await apiSetReservationStatus(request, provider.email, reservationId, 'pending')
  expect(res.status()).toBe(400)
})

test('no se puede completar una reserva sin aceptarla, ni aceptarla dos veces', async ({ request }) => {
  const { provider, reservationId } = await apiPaidReservation(request, 'Servicio regla aceptar')
  const sinAceptar = await apiSetReservationStatus(request, provider.email, reservationId, 'completed')
  expect(sinAceptar.status()).toBe(400)
  expect(await sinAceptar.text()).toContain('Primero hay que aceptar')
  expect((await apiSetReservationStatus(request, provider.email, reservationId, 'confirmed')).ok()).toBeTruthy()
  expect((await apiSetReservationStatus(request, provider.email, reservationId, 'confirmed')).status()).toBe(400)
})

test('solo el proveedor dueño acepta la reserva', async ({ request }) => {
  const { clientEmail, reservationId } = await apiPaidReservation(request, 'Servicio regla aceptar cliente')
  const otro = await apiProviderWithService(request, 'Otro servicio aceptar')
  expect((await apiSetReservationStatus(request, clientEmail, reservationId, 'confirmed')).status()).toBe(403)
  expect((await apiSetReservationStatus(request, otro.email, reservationId, 'confirmed')).status()).toBe(403)
})

test('la calificación acepta 1 a 5 y rechaza 0 y 6', async ({ request }) => {
  const { provider, clientEmail, reservationId } = await apiPaidReservation(request, 'Servicio regla rating')
  expect((await apiResolveReservation(request, provider.email, reservationId)).ok()).toBeTruthy()

  for (const rating of [0, 6]) {
    const res = await apiCreateReview(request, clientEmail, reservationId, rating)
    expect(res.status(), `rating ${rating}`).toBe(422)
  }
  const ok = await apiCreateReview(request, clientEmail, reservationId, 5)
  expect(ok.status(), await ok.text()).toBe(201)
})
