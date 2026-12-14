import { test, expect, uniqueEmail, apiRegister, apiLogin, apiProviderWithService, loginAs } from './support'
import { ADMIN, API_URL } from './env'

const auth = async (request: Parameters<typeof apiLogin>[0], email: string, password?: string) => ({
  Authorization: `Bearer ${await apiLogin(request, email, password)}`,
})

async function newClient(request: Parameters<typeof apiLogin>[0]) {
  const email = uniqueEmail('fav')
  await apiRegister(request, email)
  return { email, headers: await auth(request, email) }
}

test('el cliente agrega y quita un favorito, y repetir la acción no da error', async ({ request }) => {
  const { serviceId } = await apiProviderWithService(request, `Favorito E2E ${Date.now()}`)
  const { headers } = await newClient(request)

  for (let i = 0; i < 2; i++) {
    const add = await request.put(`${API_URL}/favorites/${serviceId}`, { headers })
    expect(add.status()).toBe(200)
    expect(await add.json()).toEqual({ service_id: serviceId, favorite: true })
  }
  expect(await (await request.get(`${API_URL}/favorites/ids`, { headers })).json()).toEqual([serviceId])
  const list = await (await request.get(`${API_URL}/favorites/`, { headers })).json()
  expect(list.map((s: { id: number }) => s.id)).toEqual([serviceId])

  for (let i = 0; i < 2; i++) {
    const del = await request.delete(`${API_URL}/favorites/${serviceId}`, { headers })
    expect(del.status()).toBe(200)
    expect(await del.json()).toEqual({ service_id: serviceId, favorite: false })
  }
  expect(await (await request.get(`${API_URL}/favorites/ids`, { headers })).json()).toEqual([])
})

test('un proveedor no puede marcar como favorito su propio servicio', async ({ request }) => {
  const provider = await apiProviderWithService(request, `Propio E2E ${Date.now()}`)
  const res = await request.put(`${API_URL}/favorites/${provider.serviceId}`, { headers: await auth(request, provider.email) })
  expect(res.status()).toBe(400)
})

test('no se puede marcar un servicio inexistente ni uno desactivado, y los favoritos viejos dejan de listarse', async ({ request }) => {
  const provider = await apiProviderWithService(request, `Inactivo E2E ${Date.now()}`)
  const { headers } = await newClient(request)

  expect((await request.put(`${API_URL}/favorites/99999999`, { headers })).status()).toBe(404)

  expect((await request.put(`${API_URL}/favorites/${provider.serviceId}`, { headers })).status()).toBe(200)
  const off = await request.delete(`${API_URL}/services/${provider.serviceId}`, { headers: await auth(request, provider.email) })
  expect(off.ok(), await off.text()).toBeTruthy()

  expect((await request.put(`${API_URL}/favorites/${provider.serviceId}`, { headers })).status()).toBe(400)
  expect(await (await request.get(`${API_URL}/favorites/`, { headers })).json()).toEqual([])
  // quitar un favorito de un servicio desactivado sí se puede
  expect((await request.delete(`${API_URL}/favorites/${provider.serviceId}`, { headers })).status()).toBe(200)
})

test('el panel del proveedor cuenta los favoritos de sus servicios activos', async ({ request }) => {
  const provider = await apiProviderWithService(request, `Contador E2E ${Date.now()}`)
  const providerHeaders = await auth(request, provider.email)
  const countFavorites = async () =>
    (await (await request.get(`${API_URL}/providers/me/dashboard`, { headers: providerHeaders })).json()).totals.favorites_count

  expect(await countFavorites()).toBe(0)
  const a = await newClient(request)
  const b = await newClient(request)
  await request.put(`${API_URL}/favorites/${provider.serviceId}`, { headers: a.headers })
  await request.put(`${API_URL}/favorites/${provider.serviceId}`, { headers: b.headers })
  expect(await countFavorites()).toBe(2)

  await request.delete(`${API_URL}/favorites/${provider.serviceId}`, { headers: b.headers })
  expect(await countFavorites()).toBe(1)

  const off = await request.delete(`${API_URL}/services/${provider.serviceId}`, { headers: providerHeaders })
  expect(off.ok(), await off.text()).toBeTruthy()
  expect(await countFavorites()).toBe(0)
})

test('la acción favoritos:gestionar viene en los grupos USER, PROVIDER y ADMIN, y sin grupos el usuario recibe 403', async ({ request }) => {
  const admin = await auth(request, ADMIN.email, ADMIN.password)
  const groups: { id: number; name: string; actions: { modulo: string; name: string }[] }[] =
    await (await request.get(`${API_URL}/groups/`, { headers: admin })).json()
  for (const name of ['USER', 'PROVIDER', 'ADMIN']) {
    const group = groups.find((g) => g.name === name)!
    expect(group.actions.some((a) => a.modulo === 'favoritos' && a.name === 'gestionar'), name).toBeTruthy()
  }

  const { serviceId } = await apiProviderWithService(request, `Permiso E2E ${Date.now()}`)
  const { headers } = await newClient(request)
  expect((await request.put(`${API_URL}/favorites/${serviceId}`, { headers })).status()).toBe(200)

  // Se saca al usuario de su grupo: sin grupos no tiene ninguna acción.
  const me = await (await request.get(`${API_URL}/auth/me`, { headers })).json()
  const userGroup = groups.find((g) => g.name === 'USER')!
  const removed = await request.delete(`${API_URL}/groups/users/${me.id}/grupos/${userGroup.id}`, { headers: admin })
  expect(removed.ok(), await removed.text()).toBeTruthy()

  for (const res of [
    await request.put(`${API_URL}/favorites/${serviceId}`, { headers }),
    await request.get(`${API_URL}/favorites/`, { headers }),
    await request.get(`${API_URL}/favorites/ids`, { headers }),
    await request.delete(`${API_URL}/favorites/${serviceId}`, { headers }),
  ]) {
    expect(res.status()).toBe(403)
  }
})

test('el cliente marca y desmarca un favorito desde la tarjeta y lo ve en Mi cuenta', async ({ page, request }) => {
  const title = `Corazon E2E ${Date.now()}`
  await apiProviderWithService(request, title)
  const { email } = await newClient(request)
  await loginAs(page, request, email)

  await page.goto(`/services?q=${encodeURIComponent(title)}`)
  const card = page.locator('.card', { hasText: title })
  const heart = card.getByRole('button', { name: 'Marcar como favorito' })
  await expect(heart).toHaveAttribute('aria-pressed', 'false')
  await heart.click()
  await expect(card.getByRole('button', { name: 'Quitar de favoritos' })).toHaveAttribute('aria-pressed', 'true')

  // sigue marcado al recargar
  await page.reload()
  await expect(page.locator('.card', { hasText: title }).getByRole('button', { name: 'Quitar de favoritos' })).toBeVisible()

  await page.goto('/account')
  await page.getByRole('button', { name: 'Mis favoritos' }).click()
  const row = page.getByRole('row', { name: new RegExp(title) })
  await expect(row).toBeVisible()
  await row.getByRole('button', { name: /Quitar .* de favoritos/ }).click()
  await expect(page.getByText('Todavía no marcaste ningún servicio como favorito.')).toBeVisible()
})

test('en el detalle del servicio el cliente guarda en favoritos y el dueño no ve el botón', async ({ page, request }) => {
  const title = `Detalle fav E2E ${Date.now()}`
  const provider = await apiProviderWithService(request, title)
  const { email } = await newClient(request)

  await loginAs(page, request, email)
  await page.goto(`/services/${provider.serviceId}`)
  // exact: el nombre 'En favoritos' también es subcadena de 'Guardar en favoritos'
  await page.getByRole('button', { name: 'Guardar en favoritos', exact: true }).click()
  await expect(page.getByRole('button', { name: 'En favoritos', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'En favoritos', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Guardar en favoritos', exact: true })).toBeVisible()

  await loginAs(page, request, provider.email)
  await page.goto(`/services/${provider.serviceId}`)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Editar' })).toBeVisible()
  await expect(page.getByRole('button', { name: /favorit/i })).toHaveCount(0)
})

test('sin la acción favoritos:gestionar no se ven los corazones ni la pestaña de favoritos', async ({ page, request }) => {
  const title = `Sin accion E2E ${Date.now()}`
  await apiProviderWithService(request, title)
  const { email, headers } = await newClient(request)

  const admin = await auth(request, ADMIN.email, ADMIN.password)
  const groups: { id: number; name: string }[] = await (await request.get(`${API_URL}/groups/`, { headers: admin })).json()
  const me = await (await request.get(`${API_URL}/auth/me`, { headers })).json()
  const removed = await request.delete(`${API_URL}/groups/users/${me.id}/grupos/${groups.find((g) => g.name === 'USER')!.id}`, { headers: admin })
  expect(removed.ok(), await removed.text()).toBeTruthy()

  await loginAs(page, request, email)
  // la pestaña guardada era "Mis favoritos" de cuando todavía tenía la acción: no debe dejar la pantalla vacía
  await page.evaluate(() => localStorage.setItem('account_active_tab', 'favorites'))
  await page.goto(`/services?q=${encodeURIComponent(title)}`)
  await expect(page.locator('.card', { hasText: title })).toBeVisible()
  await expect(page.getByRole('button', { name: /favorit/i })).toHaveCount(0)
  await page.goto('/account')
  await expect(page.getByRole('heading', { name: 'Mi perfil' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mis favoritos' })).toHaveCount(0)
})
