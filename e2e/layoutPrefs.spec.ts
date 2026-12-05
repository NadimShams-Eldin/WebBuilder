import { test, expect, type Page } from '@playwright/test'

/** The chrome actions were extracted into a factory (storeChrome.ts); this file
 *  proves in a real browser that the extraction still persists: layout actions
 *  write `qitma-layout`, workspace actions write `qitma-workspaces`, and boot
 *  reads both back. Booting itself only reads — an earlier probe expected
 *  writes at boot and concluded the opposite. */

type Stored = Record<string, unknown> | null

function readKey(page: Page, key: string): Promise<Stored> {
  return page.evaluate((storageKey) => {
    const raw = localStorage.getItem(storageKey)
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null
  }, key)
}

const storedLayout = (page: Page) => readKey(page, 'qitma-layout')
const storedWorkspaces = (page: Page) => readKey(page, 'qitma-workspaces')

const openMenu = async (page: Page, label: string) => {
  await page.getByRole('button', { name: label, exact: true }).click()
  await expect(page.getByRole('menu', { name: label })).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('booting without stored prefs reads defaults and writes no preference keys', async ({
  page,
}) => {
  // Boot only loads preferences. A previous probe expected writes here and
  // read their absence as a broken extraction.
  expect(await storedLayout(page)).toBeNull()
  expect(await storedWorkspaces(page)).toBeNull()
  // The default workspace is active and shown in the status bar.
  await expect(page.getByText('تصميم', { exact: true })).toBeVisible()
})

test('layout actions write the stored layout key', async ({ page }) => {
  await openMenu(page, 'عرض')
  await page
    .getByRole('menu', { name: 'عرض' })
    .getByRole('menuitem', { name: 'شبكة الأدلة' })
    .click()

  await expect.poll(async () => (await storedLayout(page))?.gridOverlay).toBe(true)

  await openMenu(page, 'نافذة')
  await page
    .getByRole('menu', { name: 'نافذة' })
    .getByRole('menuitem', { name: 'كثافة الواجهة: مضغوطة' })
    .click()

  await expect.poll(async () => (await storedLayout(page))?.density).toBe('compact')
})

test('workspace actions write both keys and survive a reload', async ({ page }) => {
  await openMenu(page, 'نافذة')
  await page.getByRole('menu', { name: 'نافذة' }).getByRole('menuitem', { name: 'تركيز' }).click()

  // applyWorkspace persists the layout AND names itself in the workspace key.
  await expect.poll(async () => (await storedWorkspaces(page))?.activeId).toBe('focus')
  await expect.poll(async () => (await storedLayout(page))?.density).toBe('compact')
  await expect(page.getByText('تركيز', { exact: true })).toBeVisible()

  // Make the saved layout differ from every builtin preset, so the boot
  // matcher cannot rename it back to a preset.
  await openMenu(page, 'نافذة')
  await page
    .getByRole('menu', { name: 'نافذة' })
    .getByRole('menuitem', { name: 'كثافة الواجهة: مريحة' })
    .click()

  await openMenu(page, 'نافذة')
  await page
    .getByRole('menu', { name: 'نافذة' })
    .getByRole('menuitem', { name: 'حفظ المساحة الحالية' })
    .click()

  await expect.poll(async () => (await storedWorkspaces(page))?.activeId).toBe('custom')
  expect(await storedWorkspaces(page)).toMatchObject({ custom: expect.any(Object) })

  // Boot reads both keys back: the custom workspace is offered by the window
  // menu and the status badge names it. A regression here (the store seeding
  // the factory's custom-workspace ref from storage) hid it entirely.
  await page.reload()
  await expect(page.getByText('مساحتي', { exact: true })).toBeVisible()
  await openMenu(page, 'نافذة')
  await expect(
    page.getByRole('menu', { name: 'نافذة' }).getByRole('menuitem', { name: 'مساحتي' }),
  ).toBeVisible()

  // And applying it after the reload changes the live layout.
  await page.getByRole('menu', { name: 'نافذة' }).getByRole('menuitem', { name: 'مساحتي' }).click()
  await expect.poll(async () => (await storedLayout(page))?.density).toBe('comfortable')
  await expect.poll(async () => (await storedLayout(page))?.panels).toMatchObject({ left: false })
})
