import { test, expect, type Page } from '@playwright/test'

/** End-to-end proof that the two new interactive blocks really work in the
 *  running app: they come out of the palette, the canvas renders them, the
 *  inspector edits reach the document, and the native interactivity answers a
 *  click in the live preview (in the editor a click selects the node and the
 *  canvas re-renders, which is why the flip is asserted in preview). */

const canvas = (page: Page) => page.frameLocator('iframe')

/** Selects a row in the outline tree by its visible label, then returns the
 *  left panel to the blocks list: selecting a node switches it to properties. */
async function selectInTree(page: Page, label: string) {
  await page.getByRole('button', { name: 'الطبقات' }).click()
  await page.getByRole('button', { name: label }).last().click()
  await page.getByRole('button', { name: 'القطع', exact: true }).click()
}

async function enterPreview(page: Page) {
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.locator('iframe').first()).toBeVisible()
})

test('the palette adds a toggle that renders as a switch in the canvas', async ({ page }) => {
  await page.getByRole('button', { name: 'مفتاح', exact: true }).click()
  const box = canvas(page).locator('input[type="checkbox"]').first()
  await expect(box).toBeVisible()
  await expect(box).not.toBeChecked()
  await expect(canvas(page).locator('text=تشغيل').first()).toBeVisible()
})

test('the toggle flips its native state in the live preview', async ({ page }) => {
  await page.getByRole('button', { name: 'مفتاح', exact: true }).click()
  await enterPreview(page)
  const box = canvas(page).locator('input[type="checkbox"]').first()
  await expect(box).not.toBeChecked()
  await box.check()
  await expect(box).toBeChecked()
})

test('editing the toggle label reaches the canvas', async ({ page }) => {
  await page.getByRole('button', { name: 'مفتاح', exact: true }).click()
  await canvas(page).locator('input[type="checkbox"]').first().click()
  await page.getByRole('textbox', { name: 'النص' }).first().fill('الإشعارات')
  await expect(canvas(page).locator('text=الإشعارات').first()).toBeVisible()
})

test('the tabs block switches panels in the live preview', async ({ page }) => {
  await page.getByRole('button', { name: 'تبويبات', exact: true }).click()
  // an empty tabs block has no bar yet: two container children become the
  // panels, and each add nests into the selection, so the tabs node is
  // re-selected between the two adds
  await selectInTree(page, 'تبويبات')
  await page.getByRole('button', { name: 'حاوية', exact: true }).click()
  await selectInTree(page, 'تبويبات')
  await page.getByRole('button', { name: 'حاوية', exact: true }).click()

  await expect(canvas(page).locator('[class*="-panel-0"]').first()).toBeVisible()
  await expect(canvas(page).locator('[class*="-panel-1"]').first()).toBeHidden()

  await enterPreview(page)
  await canvas(page).locator('label[class*="-tab-1"]').first().click()
  await expect(canvas(page).locator('[class*="-panel-1"]').first()).toBeVisible()
  await expect(canvas(page).locator('[class*="-panel-0"]').first()).toBeHidden()
})

test('a panel added inside tabs gets its own tab title', async ({ page }) => {
  await page.getByRole('button', { name: 'تبويبات', exact: true }).click()
  await selectInTree(page, 'تبويبات')
  await page.getByRole('button', { name: 'حاوية', exact: true }).click()
  await expect(canvas(page).locator('label[class*="-tab-0"]').first()).toBeVisible()
  await expect(canvas(page).locator('[class*="-panel-0"]').first()).toBeVisible()
})

test('the toggle disabled flag turns off again from the inspector', async ({ page }) => {
  await page.getByRole('button', { name: 'مفتاح', exact: true }).click()
  const flag = page.getByRole('checkbox', { name: 'معطّل' }).first()
  await flag.check()
  await expect(canvas(page).locator('input[type="checkbox"]').first()).toBeDisabled()
  await flag.uncheck()
  await expect(canvas(page).locator('input[type="checkbox"]').first()).toBeEnabled()
})

test('a disabled checked toggle stays put when clicked in the preview', async ({ page }) => {
  await page.getByRole('button', { name: 'مفتاح', exact: true }).click()
  await page.getByRole('checkbox', { name: 'معطّل' }).first().check()
  await page.getByRole('checkbox', { name: 'محدد' }).first().check()
  await enterPreview(page)
  const box = canvas(page).locator('input[type="checkbox"]').first()
  await expect(box).toBeDisabled()
  await expect(box).toBeChecked()
  await box.click({ force: true, timeout: 1000 }).catch(() => {})
  await expect(box).toBeDisabled()
  await expect(box).toBeChecked()
})
