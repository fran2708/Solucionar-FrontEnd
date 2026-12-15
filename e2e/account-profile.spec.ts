import { test, expect, uniqueEmail, apiRegister, apiProviderWithService, loginAs, field } from './support'

test('el perfil muestra un resumen con nombre, email y tipo de cuenta', async ({ page, request }) => {
  const email = uniqueEmail('client')
  await apiRegister(request, email, 'Ana María Pérez')
  await loginAs(page, request, email)
  await page.goto('/account')

  const resumen = page.locator('.profile-summary')
  await expect(resumen.getByRole('heading', { name: 'Ana María Pérez' })).toBeVisible()
  await expect(resumen).toContainText(email)
  await expect(resumen).toContainText('AP') // iniciales del avatar
  await expect(resumen.locator('.chip')).toHaveText(['Cliente'])
})

test('un proveedor ve su tipo de cuenta en el resumen', async ({ page, request }) => {
  const provider = await apiProviderWithService(request, `Servicio perfil ${Date.now()}`)
  await loginAs(page, request, provider.email)
  await page.goto('/account')
  await expect(page.locator('.profile-summary .chip')).toContainText(['Proveedor'])
})

test('datos personales y cambio de contraseña son tarjetas separadas que entran en la pantalla', async ({ page, request }) => {
  const email = uniqueEmail('client')
  await apiRegister(request, email, 'Cliente Layout')
  await loginAs(page, request, email)

  for (const width of [1280, 420]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/account')
    const password = page.locator('.account-card', { has: page.getByRole('heading', { name: 'Cambiar contraseña' }) })
    await expect(password).toBeVisible()
    await expect(field(page, 'Nombre')).toHaveValue('Cliente Layout') // los datos personales se ven completos

    // La tarjeta de contraseña no está metida dentro de la de perfil
    await expect(page.locator('.account-card', { has: page.getByRole('heading', { name: 'Mi perfil' }) })
      .getByRole('heading', { name: 'Cambiar contraseña' })).toHaveCount(0)

    // Nada se sale de su contenedor ni de la pantalla
    const main = await page.locator('.account-main').boundingBox()
    for (const card of await page.locator('.account-stack > .card').all()) {
      const box = await card.boundingBox()
      expect(box!.x + box!.width, `ancho ${width}`).toBeLessThanOrEqual(main!.x + main!.width + 1)
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, `desborde horizontal a ${width}px`).toBeLessThanOrEqual(0)
  }
})

test('si se borra el nombre mientras se edita, el resumen no queda con un título vacío', async ({ page, request }) => {
  const email = uniqueEmail('client')
  await apiRegister(request, email, 'Nombre Completo')
  await loginAs(page, request, email)
  await page.goto('/account')
  await field(page, 'Nombre').fill('')
  await expect(page.locator('.profile-summary').getByRole('heading', { name: 'Sin nombre' })).toBeVisible()
})

test('al guardar el nombre, el resumen lo conserva después de recargar', async ({ page, request }) => {
  const email = uniqueEmail('client')
  await apiRegister(request, email, 'Nombre Viejo')
  await loginAs(page, request, email)
  await page.goto('/account')

  await field(page, 'Nombre').fill('Nombre Nuevo')
  const guardado = page.waitForResponse((r) => r.url().includes('/users/me/profile') && r.request().method() === 'PUT')
  await page.getByRole('button', { name: 'Guardar' }).click()
  expect((await guardado).ok()).toBeTruthy()
  await page.reload()
  await expect(page.locator('.profile-summary').getByRole('heading', { name: 'Nombre Nuevo' })).toBeVisible()
})
