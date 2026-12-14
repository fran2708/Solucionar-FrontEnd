import { test, expect, uniqueEmail, apiRegister, apiLogin, apiProviderWithService, loginAs } from './support'
import { ADMIN, API_URL } from './env'

// El formulario entero es un .form-row, así que field() no distingue sus campos: se usan por posición.
const NOMBRE = 'form input >> nth=0'
const SLUG = 'form input >> nth=1'

test('el admin crea y elimina una categoría', async ({ page, request }) => {
  const nombre = `Categoría E2E ${Date.now()}`
  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/admin/categories')

  await page.locator(NOMBRE).fill(nombre)
  await expect(page.locator(SLUG)).toHaveValue(/^categoria-e2e-\d+$/) // se arma sola, sin tildes
  await page.getByRole('button', { name: 'Crear categoría' }).click()
  const fila = page.getByRole('row', { name: new RegExp(nombre) })
  await expect(fila).toBeVisible()

  page.once('dialog', (d) => d.accept())
  await fila.getByRole('button', { name: 'Eliminar' }).click()
  await expect(fila).toHaveCount(0)
})

test('no se crea una categoría con slug repetido', async ({ page, request }) => {
  const sufijo = Date.now()
  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/admin/categories')
  await page.locator(NOMBRE).fill(`Repetida ${sufijo}`)
  await page.getByRole('button', { name: 'Crear categoría' }).click()
  await expect(page.getByRole('row', { name: new RegExp(`Repetida ${sufijo}`) })).toBeVisible()

  await page.locator(NOMBRE).fill(`Repetida ${sufijo}`)
  await page.getByRole('button', { name: 'Crear categoría' }).click()
  await expect(page.getByText('Slug ya existe')).toBeVisible()
})

test('no se elimina una categoría con servicios', async ({ request }) => {
  const { serviceId } = await apiProviderWithService(request, 'Servicio de categoría fija')
  const service = await (await request.get(`${API_URL}/services/${serviceId}`)).json()
  const headers = { Authorization: `Bearer ${await apiLogin(request, ADMIN.email, ADMIN.password)}` }

  const res = await request.delete(`${API_URL}/services/categorias/${service.category_id}`, { headers })
  expect(res.status()).toBe(400)
  expect(await res.text()).toContain('servicios asociados')
})

test('un usuario común no puede crear ni eliminar categorías', async ({ request }) => {
  const email = uniqueEmail('sin-permiso-cat')
  await apiRegister(request, email)
  const headers = { Authorization: `Bearer ${await apiLogin(request, email)}` }
  expect((await request.post(`${API_URL}/services/categorias`, { headers, data: { name: 'X', slug: `x-${Date.now()}` } })).status()).toBe(403)
  expect((await request.delete(`${API_URL}/services/categorias/1`, { headers })).status()).toBe(403)
})
