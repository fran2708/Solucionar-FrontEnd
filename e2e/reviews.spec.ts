import { test, expect, apiPaidReservation, apiSetReservationStatus, apiCreateReview, loginAs, openReservation } from './support'

test('el cliente reseña una reserva completada y la reseña se ve en su cuenta y en el servicio', async ({ page, request }) => {
  const title = `Servicio E2E ${Date.now()}`
  const r = await apiPaidReservation(request, title)
  expect((await apiSetReservationStatus(request, r.provider.email, r.reservationId, 'completed')).ok()).toBeTruthy()
  const comment = `Muy buen trabajo ${Date.now()}`

  await loginAs(page, request, r.clientEmail)
  const item = await openReservation(page, title)
  await expect(item).toContainText('Completada')
  await expect(item.getByRole('button', { name: 'Cancelar' })).toHaveCount(0)

  await item.getByRole('button', { name: 'Dejar reseña' }).click()
  await item.getByRole('button', { name: '4', exact: true }).click()
  await item.getByPlaceholder('Contá cómo fue tu experiencia').fill(comment)
  await item.getByRole('button', { name: 'Enviar reseña' }).click()

  await expect(item).toContainText('Tu reseña')
  await expect(item.locator('.review-stars')).toHaveText('★★★★☆')
  await expect(item).toContainText(comment)
  await expect(item.getByRole('button', { name: 'Dejar reseña' })).toHaveCount(0)

  // Persiste: tras recargar sigue la reseña y aparece en "Mis reseñas"
  await page.reload()
  await expect(page.locator('.reservation-item', { hasText: title })).toContainText('Tu reseña')
  await page.getByRole('button', { name: 'Mis reseñas' }).click()
  const feedItem = page.locator('.review-feed-item', { hasText: title })
  await expect(feedItem).toContainText(comment)
  await expect(feedItem.locator('.review-stars')).toHaveText('★★★★☆')

  // Visible para todos en el detalle del servicio
  await page.goto(`/services/${r.serviceId}`)
  await expect(page.getByRole('button', { name: 'Todas (1)' })).toBeVisible()
  const serviceReview = page.locator('.service-review-item', { hasText: comment })
  await expect(serviceReview.locator('.review-stars')).toHaveText('★★★★☆')

  // Una sola reseña por reserva
  const again = await apiCreateReview(request, r.clientEmail, r.reservationId, 5)
  expect(again.status()).toBe(400)
  expect(await again.text()).toContain('ya tiene una reseña')
})

test('no se puede reseñar una reserva que no está completada', async ({ page, request }) => {
  const title = `Servicio E2E ${Date.now()}`
  const r = await apiPaidReservation(request, title)

  await loginAs(page, request, r.clientEmail)
  const item = await openReservation(page, title)
  await expect(item).toContainText('Pendiente')
  await expect(item.getByRole('button', { name: 'Dejar reseña' })).toHaveCount(0)

  const res = await apiCreateReview(request, r.clientEmail, r.reservationId, 5)
  expect(res.status()).toBe(400)
  expect(await res.text()).toContain('debe estar completada')
})

test('el proveedor no puede reseñar la reserva de su cliente', async ({ request }) => {
  const r = await apiPaidReservation(request, `Servicio E2E ${Date.now()}`)
  expect((await apiSetReservationStatus(request, r.provider.email, r.reservationId, 'completed')).ok()).toBeTruthy()

  const res = await apiCreateReview(request, r.provider.email, r.reservationId, 5)
  expect(res.status()).toBe(403)
})
