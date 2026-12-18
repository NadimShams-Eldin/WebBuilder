import { test, expect, type Page } from '@playwright/test'

/** The palette is a combobox: it keeps the real focus on the input and points
 *  at the active row with aria-activedescendant. That pointer is only useful
 *  if the row really carries the id — before the fix every option had an empty
 *  id, so the pointer resolved to nothing. */

async function openPalette(page: Page) {
  await page.keyboard.press('Control+k')
  const combobox = page.getByRole('combobox')
  await expect(combobox).toBeVisible()
  return combobox
}

/** Resolves the id the input points at, the way the browser does. */
async function resolveActive(page: Page, id: string | null) {
  return page.evaluate((value) => {
    const element = value ? document.getElementById(value) : null
    if (!element) return null
    return {
      role: element.getAttribute('role'),
      selected: element.getAttribute('aria-selected'),
      label: element.textContent?.trim() ?? '',
    }
  }, id)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  // wait for the shell: the shortcut listener is attached on mount
  await expect(page.getByRole('button', { name: 'ملف' })).toBeVisible()
})

test('the palette points at the active option', async ({ page }) => {
  const combobox = await openPalette(page)
  const activeId = await combobox.getAttribute('aria-activedescendant')

  expect(activeId).toBeTruthy()
  const resolved = await resolveActive(page, activeId)
  expect(resolved).not.toBeNull()
  expect(resolved?.role).toBe('option')
  expect(resolved?.selected).toBe('true')
})

test('the arrow key moves the active pointer to another real option', async ({ page }) => {
  const combobox = await openPalette(page)
  const firstId = await combobox.getAttribute('aria-activedescendant')

  await page.keyboard.press('ArrowDown')
  const secondId = await combobox.getAttribute('aria-activedescendant')

  expect(secondId).not.toBe(firstId)
  const resolved = await resolveActive(page, secondId)
  expect(resolved).not.toBeNull()
  expect(resolved?.role).toBe('option')
  expect(resolved?.selected).toBe('true')
})
