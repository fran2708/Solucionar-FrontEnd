import { test, expect, uniqueEmail, apiRegister, loginAs } from './support'
import { ADMIN } from './env'

test('un usuario sin permisos no entra al panel admin', async ({ page, request }) => {
  const email = uniqueEmail('client')
  await apiRegister(request, email)
  await loginAs(page, request, email)

  await page.goto('/admin/users')
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0)
})

test('el admin ve los paneles de usuarios y grupos', async ({ page, request }) => {
  await loginAs(page, request, ADMIN.email, ADMIN.password)

  await page.goto('/')
  await page.getByRole('link', { name: 'Admin' }).click()
  await expect(page).toHaveURL(/\/admin\/users$/)
  await expect(page.getByRole('heading', { name: 'Usuarios' })).toBeVisible()
  await expect(page.getByRole('cell', { name: ADMIN.email })).toBeVisible()

  await page.goto('/admin/groups')
  await expect(page.getByRole('heading', { name: 'Grupos' })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'ADMIN', exact: true })).toBeVisible()
})
