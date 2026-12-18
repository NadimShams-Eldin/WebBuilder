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

// Characterization for the useMenuBarModel split: the pages menu is the one
// menu the existing net never walked through the real store. Confirmed green
// on the unchanged hook before anything moved.
test('the pages menu adds a page and deletes it again', async ({ page }) => {
  await page.evaluate(() => {
    const project = {
      id: 'prj-pages',
      name: 'صفحات',
      version: 1,
      language: 'ar',
      theme: {
        fontFamily: 'sans-serif',
        backgroundColor: '#fff',
        textColor: '#000',
        direction: 'rtl',
      },
      pages: [
        {
          id: 'p1',
          name: 'الرئيسية',
          slug: 'index',
          root: {
            id: 'r',
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            interactions: [],
            children: [],
          },
        },
      ],
      assets: [],
      components: [],
    }
    localStorage.setItem(
      'qitma-project',
      JSON.stringify({ project, activePageId: 'p1', trusted: true, trustVersion: 1 }),
    )
  })
  await page.reload()

  const state = () =>
    page.evaluate(() => {
      const raw = localStorage.getItem('qitma-project')
      if (!raw) return { pages: 0, activePageId: null as string | null }
      const parsed = JSON.parse(raw) as {
        project: { pages: unknown[] }
        activePageId: string | null
      }
      return { pages: parsed.project.pages.length, activePageId: parsed.activePageId }
    })

  const before = await state()
  await page.getByRole('button', { name: 'الصفحات', exact: true }).click()
  await page
    .getByRole('menu', { name: 'الصفحات' })
    .getByRole('menuitem', { name: 'صفحة جديدة' })
    .click()

  // the new page exists and becomes the active one
  await expect.poll(async () => (await state()).pages).toBe(before.pages + 1)
  await expect.poll(async () => (await state()).activePageId).not.toBe(before.activePageId)

  // deleting it leaves the original page count again
  await page.getByRole('button', { name: 'الصفحات', exact: true }).click()
  await page
    .getByRole('menu', { name: 'الصفحات' })
    .getByRole('menuitem', { name: 'حذف الصفحة' })
    .click()
  await expect.poll(async () => (await state()).pages).toBe(before.pages)
})
