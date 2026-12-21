import { test, expect, apiLogin, apiPaidReservation, apiSetReservationStatus, loginAs } from './support'
import { ADMIN, API_URL } from './env'

type Entry = { action: string; entity: string; entity_id: number; old_value: Record<string, unknown> | null; new_value: Record<string, unknown> | null }

async function trace(request: Parameters<typeof apiLogin>[0], entity: string, id: number) {
  const headers = { Authorization: `Bearer ${await apiLogin(request, ADMIN.email, ADMIN.password)}` }
  const res = await request.get(`${API_URL}/audit/`, { headers, params: { entity, entity_id: id } })
  expect(res.ok()).toBeTruthy()
  return ((await res.json()) as Entry[]).reverse() // del más antiguo al más nuevo
}

test('la auditoría traza la reserva: alta y cambio de estado con valores anteriores y nuevos', async ({ request }) => {
  const r = await apiPaidReservation(request, `Traza reserva ${Date.now()}`)
  expect((await apiSetReservationStatus(request, r.provider.email, r.reservationId, 'confirmed')).ok()).toBeTruthy()

  const [alta, cambio] = await trace(request, 'reserva', r.reservationId)
  expect(alta.action).toBe('reservas.crear')
  expect(alta.old_value).toBeNull()
  expect(alta.new_value).toMatchObject({ status: 'pending', service_id: r.serviceId })
  expect(cambio.action).toBe('reservas.cambiar_estado')
  expect(cambio.old_value).toEqual({ status: 'pending' })
  expect(cambio.new_value).toEqual({ status: 'confirmed' })
})

test('la auditoría traza el servicio: alta, cambio de precio y baja', async ({ page, request }) => {
  const r = await apiPaidReservation(request, `Traza servicio ${Date.now()}`)
  const providerHeaders = { Authorization: `Bearer ${await apiLogin(request, r.provider.email)}` }
  expect((await request.put(`${API_URL}/services/${r.serviceId}`, { headers: providerHeaders, data: { price: 2500, title: 'Título nuevo' } })).ok()).toBeTruthy()
  expect((await request.delete(`${API_URL}/services/${r.serviceId}`, { headers: providerHeaders })).ok()).toBeTruthy()

  const [alta, cambio, baja] = await trace(request, 'servicio', r.serviceId)
  expect(alta.action).toBe('servicios.crear')
  expect(alta.new_value).toMatchObject({ price: 1000, active: true })
  expect(cambio.action).toBe('servicios.modificar')
  expect(cambio.old_value).toMatchObject({ price: 1000 })
  expect(cambio.new_value).toEqual({ price: 2500, title: 'Título nuevo' }) // solo lo que cambió
  expect(baja.action).toBe('servicios.desactivar')
  expect(baja.new_value).toEqual({ active: false })

  // el admin lo ve en pantalla, filtrando por elemento
  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/admin/audit')
  await page.locator('select').selectOption('servicio')
  await page.locator('input[type=number]').fill(String(r.serviceId))
  await page.getByRole('button', { name: 'Filtrar' }).click()
  const fila = page.getByRole('row', { name: new RegExp(`servicios.modificar servicio #${r.serviceId}\\b`) })
  await expect(fila).toContainText('price: 1000')
  await expect(fila).toContainText('price: 2500')
})
