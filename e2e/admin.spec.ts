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

test('el admin crea, renombra y elimina un grupo con diálogos propios, y puede cancelar', async ({ page, request }) => {
  const nombre = `Grupo E2E ${Date.now()}`
  await loginAs(page, request, ADMIN.email, ADMIN.password)
  await page.goto('/admin/groups')

  await page.getByRole('textbox').first().fill(nombre)
  await page.getByRole('button', { name: 'Crear grupo' }).click()
  const fila = page.getByRole('row', { name: new RegExp(nombre) })
  await expect(fila).toBeVisible()

  await fila.getByRole('button', { name: 'Renombrar' }).click()
  const dialogo = page.getByRole('dialog')
  await dialogo.getByRole('textbox').fill(`${nombre} b`)
  await dialogo.getByRole('button', { name: 'Guardar' }).click()
  const renombrada = page.getByRole('row', { name: new RegExp(`${nombre} b`) })
  await expect(renombrada).toBeVisible()

  await renombrada.getByRole('button', { name: 'Eliminar' }).click()
  await dialogo.getByRole('button', { name: 'Cancelar' }).click()
  await expect(renombrada).toBeVisible()

  await renombrada.getByRole('button', { name: 'Eliminar' }).click()
  await dialogo.getByRole('button', { name: 'Eliminar' }).click()
  await expect(renombrada).toHaveCount(0)
})
