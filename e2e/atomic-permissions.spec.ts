import { test, expect, apiLogin, apiRegister, apiPaidReservation, apiSetReservationStatus, loginAs, openReservation, uniqueEmail } from './support'
import { ADMIN, API_URL } from './env'

type Req = Parameters<typeof apiLogin>[0]

async function headersOf(request: Req, email: string, password?: string) {
  return { Authorization: `Bearer ${await apiLogin(request, email, password)}` }
}

// Crea un grupo con solo las acciones dadas y devuelve su id.
async function grupoConAcciones(request: Req, acciones: string[]) {
  const headers = await headersOf(request, ADMIN.email, ADMIN.password)
  const group = await (await request.post(`${API_URL}/groups/`, { headers, data: { name: `E2E-acciones-${Date.now()}-${Math.floor(Math.random() * 1e6)}` } })).json()
  const catalogo = (await (await request.get(`${API_URL}/groups/actions`, { headers })).json()) as { id: number; modulo: string; name: string }[]
  for (const clave of acciones) {
    const [modulo, name] = clave.split(':')
    const accion = catalogo.find((a) => a.modulo === modulo && a.name === name)
    expect(accion, `la acción ${clave} no existe: ¿corrió la migración o1?`).toBeTruthy()
    expect((await request.post(`${API_URL}/groups/${group.id}/acciones/${accion!.id}`, { headers })).ok()).toBeTruthy()
  }
  return group.id as number
}

async function ponerEnGrupo(request: Req, userId: number, groupId: number) {
  const headers = await headersOf(request, ADMIN.email, ADMIN.password)
  expect((await request.post(`${API_URL}/groups/users/${userId}/grupos/${groupId}`, { headers })).ok()).toBeTruthy()
}

async function quitarDeGrupo(request: Req, userId: number, nombre: string) {
  const headers = await headersOf(request, ADMIN.email, ADMIN.password)
  const groups = (await (await request.get(`${API_URL}/groups/`, { headers })).json()) as { id: number; name: string }[]
  const group = groups.find((g) => g.name === nombre)!
  expect((await request.delete(`${API_URL}/groups/users/${userId}/grupos/${group.id}`, { headers })).ok()).toBeTruthy()
}

async function idDe(request: Req, email: string) {
  const res = await request.get(`${API_URL}/users/me/profile`, { headers: await headersOf(request, email) })
  return (await res.json()).id as number
}

test('un grupo con una sola acción de administración solo puede hacer eso', async ({ request }) => {
  const email = uniqueEmail('solo-ver')
  await apiRegister(request, email)
  await ponerEnGrupo(request, await idDe(request, email), await grupoConAcciones(request, ['usuarios:ver']))
  const headers = await headersOf(request, email) // el token se pide después: las acciones se leen del grupo en cada pedido

  expect((await request.get(`${API_URL}/users/`, { headers })).status()).toBe(200)
  expect((await request.get(`${API_URL}/groups/`, { headers })).status()).toBe(403)
  expect((await request.get(`${API_URL}/audit/`, { headers })).status()).toBe(403)
  expect((await request.get(`${API_URL}/reports/summary`, { headers })).status()).toBe(403)
  const miId = await idDe(request, email)
  expect((await request.put(`${API_URL}/users/${miId}`, { headers, data: { full_name: 'Otro' } })).status()).toBe(403)
  expect((await request.post(`${API_URL}/groups/users/${miId}/bloquear`, { headers, data: {} })).status()).toBe(403)
})

test('cada acción de administración abre solo su pantalla', async ({ request }) => {
  const casos: [string, string, string[]][] = [
    ['auditoria:ver', `${API_URL}/audit/`, [`${API_URL}/reports/summary`, `${API_URL}/users/`]],
    ['reportes:ver', `${API_URL}/reports/summary`, [`${API_URL}/audit/`, `${API_URL}/users/`]],
    ['grupos:administrar', `${API_URL}/groups/`, [`${API_URL}/audit/`, `${API_URL}/users/`]],
  ]
  for (const [accion, permitida, prohibidas] of casos) {
    const email = uniqueEmail('una-accion')
    await apiRegister(request, email)
    await ponerEnGrupo(request, await idDe(request, email), await grupoConAcciones(request, [accion]))
    const headers = await headersOf(request, email)
    expect((await request.get(permitida, { headers })).status(), accion).toBe(200)
    for (const url of prohibidas) expect((await request.get(url, { headers })).status(), `${accion} en ${url}`).toBe(403)
  }
})

test('un proveedor con solo la acción de aceptar no puede rechazar ni resolver', async ({ request }) => {
  const r = await apiPaidReservation(request, `Servicio una acción ${Date.now()}`)
  const providerId = await idDe(request, r.provider.email)
  await ponerEnGrupo(request, providerId, await grupoConAcciones(request, ['reservas:ver_como_proveedor', 'reservas:aceptar']))
  await quitarDeGrupo(request, providerId, 'PROVIDER') // sin el grupo PROVIDER no le quedan las otras acciones

  const rechazo = await apiSetReservationStatus(request, r.provider.email, r.reservationId, 'cancelled_by_provider')
  expect(rechazo.status()).toBe(403)
  const resolver = await apiSetReservationStatus(request, r.provider.email, r.reservationId, 'completed')
  expect(resolver.status()).toBe(403)
  const aceptar = await apiSetReservationStatus(request, r.provider.email, r.reservationId, 'confirmed')
  expect(aceptar.status()).toBe(200)
  // ya aceptada, resolver sigue exigiendo su propia acción
  expect((await apiSetReservationStatus(request, r.provider.email, r.reservationId, 'completed')).status()).toBe(403)
})

test('la pantalla de reservas del proveedor solo muestra los botones que su grupo permite', async ({ page, request }) => {
  const title = `Servicio botones ${Date.now()}`
  const r = await apiPaidReservation(request, title)
  const providerId = await idDe(request, r.provider.email)
  await ponerEnGrupo(request, providerId, await grupoConAcciones(request, ['reservas:ver_como_proveedor', 'reservas:aceptar']))
  await quitarDeGrupo(request, providerId, 'PROVIDER')

  await loginAs(page, request, r.provider.email)
  const incoming = await openReservation(page, title)
  await expect(incoming.getByRole('button', { name: 'Aceptar' })).toBeVisible()
  await expect(incoming.getByRole('button', { name: 'Rechazar' })).toHaveCount(0)
})

test('la pantalla de usuarios solo ofrece las operaciones que el grupo permite', async ({ page, request }) => {
  const soloVer = uniqueEmail('panel-ver')
  await apiRegister(request, soloVer)
  await ponerEnGrupo(request, await idDe(request, soloVer), await grupoConAcciones(request, ['admin:acceder', 'usuarios:ver']))
  await loginAs(page, request, soloVer)
  await page.goto('/admin/users')
  await expect(page.getByRole('button', { name: 'Editar datos' }).first()).toHaveCount(0)
  await expect(page.getByRole('cell', { name: soloVer })).toBeVisible() // la lista carga aunque no pueda listar grupos
  await expect(page.getByRole('button', { name: 'Bloquear' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Gestionar grupos' })).toHaveCount(0)

  const conGrupos = uniqueEmail('panel-grupos')
  await apiRegister(request, conGrupos)
  await ponerEnGrupo(request, await idDe(request, conGrupos), await grupoConAcciones(request, ['admin:acceder', 'usuarios:ver', 'usuarios:editar', 'grupos:asignar_usuarios']))
  await loginAs(page, request, conGrupos)
  await page.goto('/admin/users')
  await expect(page.getByRole('button', { name: 'Gestionar grupos' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Editar datos' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Bloquear' })).toHaveCount(0)
})
