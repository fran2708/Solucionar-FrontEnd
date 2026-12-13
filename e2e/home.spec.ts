import { test, expect } from './support'

test('la home carga', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Tu solución para el hogar, hoy' })).toBeVisible()
})
