import { test, expect, uniqueEmail, apiRegister, apiLogin, apiProviderWithService, loginAs } from './support'
import { ADMIN, API_URL } from './env'

// El formulario de alta es una barra de filtros, así que field() no distingue sus campos: se usan por posición.
const NOMBRE = 'form input >> nth=0'
const SLUG = 'form input >> nth=1'

type Req = Parameters<typeof apiLogin>[0]
type Cat = { id: number; name: string; slug: string; parent_id: number | null }
type Entry = { action: string; old_value: Record<string, unknown> | null; new_value: Record<string, unknown> | null }

async function adminHeaders(request: Req) {
  return { Authorization: `Bearer ${await apiLogin(request, ADMIN.email, ADMIN.password)}` }
}

async function apiCrearCategoria(request: Req, nombre: string, parentId: number | null = null): Promise<Cat> {
  const slug = `${nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 7)}`
  const res = await request.post(`${API_URL}/services/categorias`, { headers: await adminHeaders(request), data: { name: nombre, slug, parent_id: parentId } })
  expect(res.ok(), await res.text()).toBeTruthy()
  return res.json()
}

const apiEditarCategoria = async (request: Req, id: number, data: { name: string; slug: string; parent_id: number | null }) =>
  request.put(`${API_URL}/services/categorias/${id}`, { headers: await adminHeaders(request), data })

async function ediciones(request: Req, id: number) {
  const res = await request.get(`${API_URL}/audit/`, { headers: await adminHeaders(request), params: { entity: 'categoria', entity_id: id } })
  expect(res.ok()).toBeTruthy()
  return ((await res.json()) as Entry[]).filter((e) => e.action === 'categorias.editar')
}

test('el admin crea y elimina una categoría', async ({ page, request }) => {
  const nombre = `Categoría E2E ${Date.now()}`
  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/admin/categories')

  await page.locator(NOMBRE).fill(nombre)
  await expect(page.locator(SLUG)).toHaveValue(/^categoria-e2e-\d+$/) // se arma sola, sin tildes
  await page.getByRole('button', { name: 'Crear categoría' }).click()
  const fila = page.getByRole('row', { name: new RegExp(nombre) })
  await expect(fila).toBeVisible()

  await fila.getByRole('button', { name: 'Eliminar' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click()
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

test('el admin edita una categoría y la edición queda en la auditoría', async ({ page, request }) => {
  const sufijo = Date.now()
  const cat = await apiCrearCategoria(request, `Para editar ${sufijo}`)
  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/admin/categories')

  await page.getByRole('row', { name: new RegExp(`Para editar ${sufijo}`) }).getByRole('button', { name: 'Editar' }).click()
  await page.getByLabel('Nombre de la categoría').fill(`Editada ${sufijo}`)
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByRole('row', { name: new RegExp(`Editada ${sufijo}`) })).toBeVisible()

  const [edicion] = await ediciones(request, cat.id)
  expect(edicion.old_value).toEqual({ name: `Para editar ${sufijo}` })
  expect(edicion.new_value).toEqual({ name: `Editada ${sufijo}` })
})

test('cancelar la edición no cambia la categoría', async ({ page, request }) => {
  const sufijo = Date.now()
  const cat = await apiCrearCategoria(request, `Sin cambios ${sufijo}`)
  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/admin/categories')

  await page.getByRole('row', { name: new RegExp(`Sin cambios ${sufijo}`) }).getByRole('button', { name: 'Editar' }).click()
  await page.getByLabel('Nombre de la categoría').fill('Otro nombre')
  await page.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('row', { name: new RegExp(`Sin cambios ${sufijo}`) })).toBeVisible()
  expect(await ediciones(request, cat.id)).toHaveLength(0)
  const guardada = await (await request.get(`${API_URL}/services/categorias/${cat.id}`)).json()
  expect(guardada.name).toBe(`Sin cambios ${sufijo}`)
})

test('guardar una categoría sin cambios no deja una entrada de auditoría', async ({ request }) => {
  const cat = await apiCrearCategoria(request, `Igual ${Date.now()}`)
  const res = await apiEditarCategoria(request, cat.id, { name: cat.name, slug: cat.slug, parent_id: null })
  expect(res.status()).toBe(200)
  expect(await ediciones(request, cat.id)).toHaveLength(0)
})

test('no se edita una categoría con el slug de otra', async ({ request }) => {
  const sufijo = Date.now()
  const a = await apiCrearCategoria(request, `Slug A ${sufijo}`)
  const b = await apiCrearCategoria(request, `Slug B ${sufijo}`)
  const res = await apiEditarCategoria(request, b.id, { name: b.name, slug: a.slug, parent_id: null })
  expect(res.status()).toBe(400)
  expect(await res.text()).toContain('Slug ya existe')
})

test('una categoría no puede ser su propio padre ni quedar dentro de sus subcategorías', async ({ request }) => {
  const sufijo = Date.now()
  const padre = await apiCrearCategoria(request, `Padre ${sufijo}`)
  const hija = await apiCrearCategoria(request, `Hija ${sufijo}`, padre.id)

  const propio = await apiEditarCategoria(request, padre.id, { name: padre.name, slug: padre.slug, parent_id: padre.id })
  expect(propio.status()).toBe(400)
  const ciclo = await apiEditarCategoria(request, padre.id, { name: padre.name, slug: padre.slug, parent_id: hija.id })
  expect(ciclo.status()).toBe(400)
  expect(await ciclo.text()).toContain('subcategorías')
})

test('un usuario común no puede crear, editar ni eliminar categorías', async ({ request }) => {
  const email = uniqueEmail('sin-permiso-cat')
  await apiRegister(request, email)
  const headers = { Authorization: `Bearer ${await apiLogin(request, email)}` }
  expect((await request.post(`${API_URL}/services/categorias`, { headers, data: { name: 'X', slug: `x-${Date.now()}` } })).status()).toBe(403)
  expect((await request.put(`${API_URL}/services/categorias/1`, { headers, data: { name: 'X', slug: `x-${Date.now()}`, parent_id: null } })).status()).toBe(403)
  expect((await request.delete(`${API_URL}/services/categorias/1`, { headers })).status()).toBe(403)
})
