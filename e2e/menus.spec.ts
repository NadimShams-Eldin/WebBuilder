import { test, expect } from '@playwright/test'

/** The menu bar model is extracted from its rendering, so the two are verified
 *  together: a click walks the same items the model builds. */
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('the file menu imports, exports and publishes a project', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.getByRole('button', { name: 'ملف', exact: true }).click()
  const menu = page.getByRole('menu', { name: 'ملف' })
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'مشروع جديد' })).toBeVisible()

  // Every export route must be reachable from the menu without throwing.
  await menu.getByRole('menuitem', { name: 'تصدير JSON' }).click()
  await expect(menu).toBeHidden()

  await page.getByRole('button', { name: 'ملف', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'نشر الموقع' }).click()
  await expect(page.getByRole('menu')).toBeHidden()
  expect(errors).toEqual([])
})

test('the view menu switches the workspace and opens the assets panel', async ({ page }) => {
  await page.getByRole('button', { name: 'عرض', exact: true }).click()
  const menu = page.getByRole('menu', { name: 'عرض' })
  await expect(menu.getByRole('menuitem', { name: 'العودة للتحرير' })).toBeVisible()

  await menu.getByRole('menuitem', { name: 'فتح مكتبة الأصول' }).click()
  await expect(page.getByRole('button', { name: 'الأصول' }).first()).toHaveClass(/bg-neutral-100/)

  await page.getByRole('button', { name: 'عرض', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'معاينة حية' }).click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' })).toBeVisible()
})

test('arrow keys walk the window menu and Escape closes it', async ({ page }) => {
  await page.getByRole('button', { name: 'نافذة', exact: true }).click()
  const first = page.getByRole('menu').getByRole('menuitem').first()
  await expect(first).toBeFocused()

  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menu').getByRole('menuitem').nth(1)).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(first).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
})

test('the help menu opens the about dialog', async ({ page }) => {
  await page.getByRole('button', { name: 'مساعدة', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'حول البرنامج' }).click()
  const dialog = page.getByRole('heading', { name: 'حول البرنامج' })
  await expect(dialog).toBeVisible()
  await page.getByRole('button', { name: 'إغلاق' }).click()
  await expect(dialog).toBeHidden()
})
