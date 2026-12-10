import { test, expect } from '@playwright/test'

/** Characterization for the PublishDialog split: its own interactions were
 *  never covered — the menus spec only clicks the menu item that opens it.
 *  Written and confirmed green on the unchanged dialog before any move. */

const dialog = (page: import('@playwright/test').Page) => page.getByRole('dialog')

async function openDialog(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'ملف', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'نشر الموقع' }).click()
  await expect(dialog(page)).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('publishing from the dialog shows the share link section', async ({ page }) => {
  await openDialog(page)
  await dialog(page).getByRole('button', { name: 'نشر الآن' }).click()

  await expect(dialog(page).getByText('الموقع منشور')).toBeVisible()
  await expect(dialog(page).getByText('رابط المشاركة')).toBeVisible()
  // the share input carries a real href, not an empty placeholder
  await expect
    .poll(() =>
      dialog(page)
        .locator('input[readonly]')
        .first()
        .inputValue()
        .then((value) => value.length),
    )
    .toBeGreaterThan(10)
})

test('the published site is listed in the history and can be unpublished', async ({ page }) => {
  await openDialog(page)
  await dialog(page).getByRole('button', { name: 'نشر الآن' }).click()
  await expect(dialog(page).getByText('منشورات هذا المتصفح')).toBeVisible()

  const historyLink = dialog(page).getByRole('link').filter({ hasText: /.+/ }).last()
  await expect(historyLink).toBeVisible()
  await dialog(page).getByRole('button', { name: 'إلغاء النشر' }).click()
  await expect(dialog(page).getByRole('button', { name: 'إلغاء النشر' })).toHaveCount(0)
})

test('Escape closes the publish dialog', async ({ page }) => {
  await openDialog(page)
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
})

test('clicking the backdrop closes the publish dialog', async ({ page }) => {
  await openDialog(page)
  await page.mouse.click(8, 8)
  await expect(dialog(page)).toHaveCount(0)
})
