import { test, expect, uniqueEmail, apiRegister, loginAs } from './support'

test('el pie de página es legible sobre fondo oscuro y el logo no se estira', async ({ page }) => {
  await page.goto('/login')
  const pie = page.locator('.site-footer')
  const enlace = pie.getByRole('link', { name: 'Cómo funciona' })
  await expect(enlace).toHaveCSS('color', 'rgb(203, 213, 225)') // no el azul por defecto del navegador
  await expect(pie.locator('.muted')).toHaveCSS('color', 'rgb(148, 163, 184)')
  const logo = await pie.locator('.logo-dot').boundingBox()
  expect(logo!.width, 'el logo ocupaba toda la columna').toBeLessThan(80)
})

test('en celular las columnas del pie se apilan y no hay desborde', async ({ page }) => {
  await page.setViewportSize({ width: 420, height: 900 })
  await page.goto('/login')
  const pie = page.locator('.site-footer')
  const compania = await pie.getByText('Compañía', { exact: true }).boundingBox()
  const contacto = await pie.getByText('Contacto', { exact: true }).boundingBox()
  expect(contacto!.y).toBeGreaterThan(compania!.y + compania!.height)
  expect(Math.abs(contacto!.x - compania!.x)).toBeLessThan(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})

test('Cómo funciona, desde otra página, lleva a esa sección de la home', async ({ page }) => {
  await page.goto('/login')
  await page.locator('.site-footer').getByRole('link', { name: 'Cómo funciona' }).click()
  await expect(page).toHaveURL(/\/#como-funciona$/)
  await expect(page.locator('#como-funciona').getByRole('heading', { name: 'Cómo funciona' })).toBeInViewport({ ratio: 1 })
})

test('Conviértete en proveedor lleva al formulario si hay sesión, y al login si no', async ({ page, request }) => {
  await page.goto('/')
  await page.locator('.site-footer').getByRole('link', { name: 'Conviértete en proveedor' }).click()
  await expect(page).toHaveURL(/\/login$/) // sin sesión, la ruta protegida pide ingresar

  const email = uniqueEmail('client')
  await apiRegister(request, email)
  await loginAs(page, request, email)
  await page.goto('/')
  await page.locator('.site-footer').getByRole('link', { name: 'Conviértete en proveedor' }).click()
  await expect(page).toHaveURL(/\/become-provider$/)
  await expect(page).toHaveTitle('Convertirme en proveedor · Solucion.ar')
})

test('Términos y privacidad abre su página, también sin sesión', async ({ page }) => {
  await page.goto('/login')
  await page.locator('.site-footer').getByRole('link', { name: 'Términos y privacidad' }).click()
  await expect(page).toHaveURL(/\/terms$/)
  await expect(page).toHaveTitle('Términos y privacidad · Solucion.ar')
  await expect(page.getByRole('heading', { name: 'Términos y privacidad', level: 1 })).toBeVisible()
})
