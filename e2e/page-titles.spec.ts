import { test, expect, uniqueEmail, apiRegister, loginAs } from './support'
import { ADMIN } from './env'

test('las páginas públicas tienen título propio y la home el nombre del sitio', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Solucion.ar')
  await page.goto('/login')
  await expect(page).toHaveTitle('Iniciar sesión · Solucion.ar')
  await page.goto('/register')
  await expect(page).toHaveTitle('Crear cuenta · Solucion.ar')
})

test('el título cambia al navegar dentro de la aplicación con sesión', async ({ page, request }) => {
  const email = uniqueEmail('client')
  await apiRegister(request, email)
  await loginAs(page, request, email)

  await page.goto('/')
  await expect(page).toHaveTitle('Solucion.ar')
  await page.getByRole('link', { name: 'Servicios', exact: true }).first().click()
  await expect(page).toHaveURL(/\/services$/)
  await expect(page).toHaveTitle('Servicios · Solucion.ar')

  await page.goto('/account')
  await expect(page).toHaveTitle('Mi cuenta · Solucion.ar')
  await page.goto('/my-bookings')
  await expect(page).toHaveTitle('Mis reservas · Solucion.ar')
})

test('el panel de administración tiene un título por sección', async ({ page, request }) => {
  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/admin/users')
  await expect(page).toHaveTitle('Administración de usuarios · Solucion.ar')
  await page.goto('/admin/categories')
  await expect(page).toHaveTitle('Administración de categorías · Solucion.ar')
  await page.goto('/admin/audit')
  await expect(page).toHaveTitle('Auditoría · Solucion.ar')
  await page.goto('/admin/groups')
  await expect(page).toHaveTitle('Administración de grupos · Solucion.ar')
  await page.goto('/admin/reports')
  await expect(page).toHaveTitle('Reportes · Solucion.ar')
})

test('el ícono de la pestaña es el logo de Solucion.ar y no el de Vite', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg')
  const res = await request.get('/favicon.svg')
  expect(res.ok()).toBeTruthy()
  expect(res.headers()['content-type']).toContain('svg')
  expect(await res.text()).toContain('SA')
})
