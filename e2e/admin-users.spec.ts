import { test, expect, uniqueEmail, apiRegister, apiLogin, loginAs, field } from './support'
import { ADMIN, API_URL, PASSWORD } from './env'

async function adminHeaders(request: Parameters<typeof apiLogin>[0]) {
  return { Authorization: `Bearer ${await apiLogin(request, ADMIN.email, ADMIN.password)}` }
}

async function userId(request: Parameters<typeof apiLogin>[0], email: string) {
  const res = await request.get(`${API_URL}/users/`, { headers: await adminHeaders(request) })
  return ((await res.json()) as { id: number; email: string }[]).find((u) => u.email === email)!.id
}

test('el admin edita los datos de un usuario y queda auditado con valores anteriores y nuevos', async ({ page, request }) => {
  const email = uniqueEmail('editar')
  await apiRegister(request, email, 'Nombre Original')
  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/admin/users')

  const fila = page.getByRole('row').filter({ hasText: email })
  await fila.getByRole('button', { name: 'Editar datos' }).click()
  await field(page, 'Nombre completo').fill('Nombre Corregido')
  await field(page, 'Ciudad').fill('Rosario')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByRole('button', { name: 'Guardar cambios' })).toBeHidden()
  await expect(fila).toContainText('Nombre Corregido')

  const perfil = await request.get(`${API_URL}/users/me/profile`, { headers: { Authorization: `Bearer ${await apiLogin(request, email)}` } })
  expect(await perfil.json()).toMatchObject({ full_name: 'Nombre Corregido', city: 'Rosario' })

  const id = await userId(request, email)
  const audit = await request.get(`${API_URL}/audit/`, { headers: await adminHeaders(request), params: { entity: 'usuario', entity_id: id } })
  const [evento] = (await audit.json()) as { action: string; old_value: Record<string, unknown>; new_value: Record<string, unknown> }[]
  expect(evento.action).toBe('usuarios.modificar')
  expect(evento.old_value).toMatchObject({ full_name: 'Nombre Original' })
  expect(evento.new_value).toMatchObject({ full_name: 'Nombre Corregido', city: 'Rosario' })
})

test('la edición de usuarios valida el email repetido y el nombre vacío, y exige ser admin', async ({ request }) => {
  const a = uniqueEmail('a')
  const b = uniqueEmail('b')
  await apiRegister(request, a)
  await apiRegister(request, b)
  const headers = await adminHeaders(request)
  const id = await userId(request, a)

  expect((await request.put(`${API_URL}/users/${id}`, { headers, data: { email: b } })).status()).toBe(400)
  expect((await request.put(`${API_URL}/users/${id}`, { headers, data: { full_name: '' } })).status()).toBe(422)
  expect((await request.put(`${API_URL}/users/${id}`, { headers, data: { full_name: '   ' } })).status()).toBe(400)
  expect((await request.put(`${API_URL}/users/99999999`, { headers, data: { city: 'X' } })).status()).toBe(404)

  const comun = { Authorization: `Bearer ${await apiLogin(request, b)}` }
  expect((await request.put(`${API_URL}/users/${id}`, { headers: comun, data: { city: 'X' } })).status()).toBe(403)
  expect((await request.post(`${API_URL}/users/${id}/reset-password`, { headers: comun })).status()).toBe(403)
})

test('el admin restablece la contraseña: la temporal funciona, la anterior no y el usuario recibe un aviso', async ({ page, request }) => {
  const email = uniqueEmail('reset')
  await apiRegister(request, email)
  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/admin/users')

  const fila = page.getByRole('row').filter({ hasText: email })
  await fila.getByRole('button', { name: 'Restablecer contraseña' }).click()
  await page.getByRole('button', { name: 'Confirmar' }).click()
  const temporal = (await page.locator('.alert--success strong').innerText()).trim()
  expect(temporal.length).toBeGreaterThanOrEqual(8)

  expect((await request.post(`${API_URL}/auth/login`, { form: { username: email, password: PASSWORD } })).status()).toBe(401)
  const token = await apiLogin(request, email, temporal)

  const avisos = await request.get(`${API_URL}/notifications/`, { headers: { Authorization: `Bearer ${token}` } })
  expect(((await avisos.json()) as { type: string }[]).some((n) => n.type === 'seguridad')).toBeTruthy()

  const id = await userId(request, email)
  const audit = await request.get(`${API_URL}/audit/`, { headers: await adminHeaders(request), params: { entity: 'usuario', entity_id: id } })
  const texto = JSON.stringify(await audit.json())
  expect(texto).toContain('usuarios.resetear_clave')
  expect(texto).not.toContain(temporal) // la clave temporal nunca se guarda en la auditoría
})

test('el admin no puede restablecer su propia contraseña desde este endpoint', async ({ request }) => {
  const headers = await adminHeaders(request)
  const res = await request.post(`${API_URL}/users/${await userId(request, ADMIN.email)}/reset-password`, { headers })
  expect(res.status()).toBe(400)
})
