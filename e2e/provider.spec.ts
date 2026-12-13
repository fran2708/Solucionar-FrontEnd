import { test, expect, field, uniqueEmail, apiRegister, loginAs } from './support'
import { VALID_CUIT } from './env'

test('un usuario se hace proveedor y publica un servicio', async ({ page, request }) => {
  const email = uniqueEmail('provider')
  await apiRegister(request, email)
  await loginAs(page, request, email)

  await page.goto('/become-provider')
  await field(page, 'Nombre legal / Razón social').fill('Proveedor E2E SRL')
  await field(page, 'CUIT/CUIL (11 dígitos)').fill(VALID_CUIT)
  await page.getByPlaceholder('Alias', { exact: true }).fill('proveedor.e2e')
  await page.getByRole('button', { name: 'Guardar y activar' }).click()
  await expect(page).toHaveURL(/\/account$/)

  const title = `Servicio E2E ${Date.now()}`
  await page.goto('/services/new')
  const category = field(page, 'Categoría')
  await expect(category).toBeEnabled() // las categorías ya cargaron
  await category.selectOption({ index: 1 })
  await field(page, 'Título').fill(title)
  await field(page, 'Descripción').fill('Servicio creado por los tests E2E')
  await field(page, 'Precio').fill('1500')
  await page.getByRole('button', { name: 'Crear servicio' }).click()

  await expect(page).toHaveURL(/\/services\/\d+$/)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()

  await page.goto(`/services?q=${encodeURIComponent(title)}`)
  await expect(page.getByText(title).first()).toBeVisible()
})
