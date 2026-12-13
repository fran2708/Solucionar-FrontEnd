import { test, expect, field, uniqueEmail, apiRegister } from './support'
import { PASSWORD } from './env'

test('una ruta protegida redirige a /login sin sesión', async ({ page }) => {
  await page.goto('/my-bookings')
  await expect(page).toHaveURL(/\/login$/)
})

test('registro, login y logout', async ({ page }) => {
  const email = uniqueEmail('client')

  await page.goto('/register')
  await field(page, 'Nombre y apellido').fill('Cliente E2E')
  await field(page, 'Email').fill(email)
  await field(page, 'Contraseña').fill(PASSWORD)
  await page.getByLabel(/Ley 25\.326/).check()
  await page.getByLabel(/Acepto Términos/).check()
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL(/\/login$/)

  await field(page, 'Email').fill(email)
  await field(page, 'Contraseña').fill(PASSWORD)
  await page.getByRole('button', { name: 'Ingresar' }).click()
  const logout = page.getByRole('button', { name: 'Salir' })
  await expect(logout).toBeVisible()

  await logout.click()
  await expect(page.getByRole('link', { name: 'Iniciar sesión' })).toBeVisible()
  await page.goto('/account')
  await expect(page).toHaveURL(/\/login$/)
})

test('login con contraseña incorrecta muestra el error', async ({ page, request }) => {
  const email = uniqueEmail('client')
  await apiRegister(request, email)

  await page.goto('/login')
  await field(page, 'Email').fill(email)
  await field(page, 'Contraseña').fill('incorrecta')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page.getByText('Credenciales inválidas')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
})
