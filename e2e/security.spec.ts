import { test, expect, uniqueEmail, apiRegister, apiLogin, loginAs, field } from './support'
import { ADMIN, API_URL, PASSWORD } from './env'

const NUEVA = 'Nueva-Clave-456'

async function adminHeaders(request: Parameters<typeof apiLogin>[0]) {
  return { Authorization: `Bearer ${await apiLogin(request, ADMIN.email, ADMIN.password)}` }
}

test('el usuario cambia su contraseña desde Mi cuenta', async ({ page, request }) => {
  const email = uniqueEmail('clave')
  await apiRegister(request, email)
  await loginAs(page, request, email)
  await page.goto('/account')

  await field(page, 'Contraseña actual').fill('incorrecta-123')
  await field(page, 'Contraseña nueva').fill(NUEVA)
  await field(page, 'Repetir contraseña nueva').fill(NUEVA)
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click()
  await expect(page.getByText('La contraseña actual es incorrecta')).toBeVisible()

  await field(page, 'Contraseña actual').fill(PASSWORD)
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click()
  await expect(page.getByText('Contraseña actualizada.')).toBeVisible()

  const viejo = await request.post(`${API_URL}/auth/login`, { form: { username: email, password: PASSWORD } })
  expect(viejo.status()).toBe(401)
  await apiLogin(request, email, NUEVA)
})

test('la nueva contraseña debe tener al menos 8 caracteres', async ({ request }) => {
  const email = uniqueEmail('clave-corta')
  await apiRegister(request, email)
  const headers = { Authorization: `Bearer ${await apiLogin(request, email)}` }
  const res = await request.post(`${API_URL}/auth/change-password`, { headers, data: { current_password: PASSWORD, new_password: 'corta' } })
  expect(res.status()).toBe(422)
})

test('la auditoría registra login, login fallido y cambio de contraseña', async ({ request }) => {
  const email = uniqueEmail('audit')
  await apiRegister(request, email)
  await request.post(`${API_URL}/auth/login`, { form: { username: email, password: 'mala-clave-1' } })
  const token = await apiLogin(request, email)
  await request.post(`${API_URL}/auth/change-password`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { current_password: PASSWORD, new_password: NUEVA },
  })
  await request.post(`${API_URL}/auth/logout`, { headers: { Authorization: `Bearer ${token}` } })

  const res = await request.get(`${API_URL}/audit/`, { headers: await adminHeaders(request), params: { user_email: email } })
  expect(res.ok()).toBeTruthy()
  const actions = (await res.json()).map((e: { action: string }) => e.action)
  for (const a of ['auth.registro', 'auth.login_fallido', 'auth.login', 'auth.cambio_clave', 'auth.logout']) {
    expect(actions, a).toContain(a)
  }
})

test('un usuario común no puede ver la auditoría ni los reportes', async ({ request }) => {
  const email = uniqueEmail('sin-permiso')
  await apiRegister(request, email)
  const headers = { Authorization: `Bearer ${await apiLogin(request, email)}` }
  expect((await request.get(`${API_URL}/audit/`, { headers })).status()).toBe(403)
  expect((await request.get(`${API_URL}/reports/summary`, { headers })).status()).toBe(403)
})

test('el admin ve la auditoría y los reportes con gráficos', async ({ page, request }) => {
  await loginAs(page, request, ADMIN.email, ADMIN.password)

  await page.goto('/admin/audit')
  await expect(page.getByRole('heading', { name: 'Auditoría' })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'auth.login', exact: true }).first()).toBeVisible()

  await page.goto('/admin/reports')
  await expect(page.getByRole('heading', { name: 'Reportes' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Reservas por estado' })).toBeVisible()
})

test('el admin edita y elimina grupos, salvo los del sistema', async ({ request }) => {
  const headers = await adminHeaders(request)
  const name = `E2E-${Date.now()}`

  const created = await request.post(`${API_URL}/groups/`, { headers, data: { name, description: 'temporal' } })
  expect(created.status()).toBe(201)
  const { id } = await created.json()

  const renamed = await request.put(`${API_URL}/groups/${id}`, { headers, data: { name: `${name}-b`, active: false } })
  expect(renamed.ok()).toBeTruthy()
  expect(await renamed.json()).toMatchObject({ name: `${name}-b`, active: false })

  const deleted = await request.delete(`${API_URL}/groups/${id}`, { headers })
  expect(deleted.ok()).toBeTruthy()

  const groups = await (await request.get(`${API_URL}/groups/`, { headers })).json()
  expect(groups.map((g: { id: number }) => g.id)).not.toContain(id)

  const admin = groups.find((g: { name: string }) => g.name === 'ADMIN')
  expect((await request.delete(`${API_URL}/groups/${admin.id}`, { headers })).status()).toBe(400)
  expect((await request.put(`${API_URL}/groups/${admin.id}`, { headers, data: { active: false } })).status()).toBe(400)
})

test('no se elimina un grupo con usuarios asignados', async ({ request }) => {
  const headers = await adminHeaders(request)
  const email = uniqueEmail('miembro')
  await apiRegister(request, email)
  const users = await (await request.get(`${API_URL}/users/`, { headers })).json()
  const user = users.find((u: { email: string }) => u.email === email)

  const { id } = await (await request.post(`${API_URL}/groups/`, { headers, data: { name: `E2E-miembros-${Date.now()}` } })).json()
  await request.post(`${API_URL}/groups/users/${user.id}/grupos/${id}`, { headers })
  expect((await request.delete(`${API_URL}/groups/${id}`, { headers })).status()).toBe(400)

  await request.delete(`${API_URL}/groups/users/${user.id}/grupos/${id}`, { headers })
  expect((await request.delete(`${API_URL}/groups/${id}`, { headers })).ok()).toBeTruthy()
})
