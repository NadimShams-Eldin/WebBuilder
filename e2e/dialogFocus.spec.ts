import { test, expect, type Page } from '@playwright/test'

/** The editor chrome opens modal dialogs (publish, shortcuts, command palette).
 *  A dialog that never takes the focus leaves the keyboard user behind the
 *  overlay, and a Tab that walks out of it loses the place. These tests pin
 *  the three halves of the APG dialog pattern: focus moves in, focus stays,
 *  focus comes back to whatever opened the dialog. */

const dialog = (page: Page) => page.getByRole('dialog')

/** Whether the focus currently sits inside the dialog. */
async function focusInsideDialog(page: Page) {
  return page.evaluate(() => {
    const element = document.querySelector('[role="dialog"]')
    return Boolean(element && document.activeElement && element.contains(document.activeElement))
  })
}

async function activeText(page: Page) {
  return page.evaluate(() => document.activeElement?.textContent?.trim() ?? '')
}

async function openPublishFromMenu(page: Page) {
  await page.getByRole('button', { name: 'ملف', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'نشر الموقع' }).click()
  await expect(dialog(page)).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('button', { name: 'ملف', exact: true })).toBeVisible()
})

test('the publish dialog takes the focus', async ({ page }) => {
  await openPublishFromMenu(page)
  expect(await focusInsideDialog(page)).toBe(true)
})

test('Tab stays inside the publish dialog', async ({ page }) => {
  await openPublishFromMenu(page)
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press('Tab')
    expect(await focusInsideDialog(page)).toBe(true)
  }
})

test('the focus goes back to the menu that opened the dialog', async ({ page }) => {
  await openPublishFromMenu(page)
  await page.keyboard.press('Escape')
  await expect(dialog(page)).toHaveCount(0)
  expect(await activeText(page)).toBe('ملف')
})

test('the command palette keeps the focus on its input', async ({ page }) => {
  await page.keyboard.press('Control+k')
  const combobox = page.getByRole('combobox')
  await expect(combobox).toBeVisible()
  await expect(combobox).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(combobox).toBeFocused()
})

test('closing a menu with the keyboard gives the focus back to its trigger', async ({ page }) => {
  await page.getByRole('button', { name: 'ملف', exact: true }).click()
  await expect(page.getByRole('menu')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  expect(await activeText(page)).toBe('ملف')
})

test('clicking outside a menu leaves the focus where the click landed', async ({ page }) => {
  await page.getByRole('button', { name: 'ملف', exact: true }).click()
  await expect(page.getByRole('menu')).toBeVisible()
  await page.getByRole('button', { name: '100%' }).click()
  await expect(page.getByRole('menu')).toHaveCount(0)
  expect(await activeText(page)).toBe('100%')
})
