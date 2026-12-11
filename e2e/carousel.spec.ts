import { test, expect, type Page } from '@playwright/test'

/** End-to-end proof that the carousel works in the running app: the rendered
 *  structure, the prev/next/dot navigation, the live region, and the pause
 *  control when rotation is on. */

const STORAGE_KEY = 'qitma-project'

const canvas = (page: Page) => page.frameLocator('iframe')

/** Seed a project whose page holds a two-slide carousel. */
async function seedCarousel(page: Page, interval?: number) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(
    ({ key, seconds }) => {
      const slide = (id: string, text: string) => ({
        id,
        type: 'heading',
        name: id,
        props: { text, level: 3 },
        style: {},
        animation: null,
        interactions: [],
        children: [],
      })
      const project = {
        id: 'prj-carousel',
        name: 'معرض',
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
            name: 'Home',
            slug: 'index',
            root: {
              id: 'r',
              type: 'container',
              name: 'root',
              props: {},
              style: {},
              animation: null,
              interactions: [],
              children: [
                {
                  id: 'cr1',
                  type: 'carousel',
                  name: 'معرض',
                  props: seconds === undefined ? {} : { interval: seconds },
                  style: {},
                  animation: null,
                  interactions: [],
                  children: [slide('s1', 'واحد'), slide('s2', 'اثنان')],
                },
              ],
            },
          },
        ],
        assets: [],
        components: [],
      }
      localStorage.setItem(key, JSON.stringify({ project, activePageId: 'p1', trusted: true }))
    },
    { key: STORAGE_KEY, seconds: interval },
  )
  await page.reload()
  await expect(page.locator('iframe').first()).toBeVisible()
}

/** The carousel region inside the rendered document (canvas or preview). */
const theFrame = (page: Page) => canvas(page).locator('[data-qcarousel]')

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('the preview renders the carousel structure', async ({ page }) => {
  await seedCarousel(page)
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()

  const region = theFrame(page)
  await expect(region).toHaveAttribute('aria-roledescription', 'كاروسيل')
  // two slides, the second hidden
  await expect(region.locator('[data-qcarousel-slide="0"]')).toBeVisible()
  await expect(region.locator('[data-qcarousel-slide="1"]')).toBeHidden()
  // controls and dots
  await expect(region.locator('[data-qcarousel-prev]')).toBeVisible()
  await expect(region.locator('[data-qcarousel-next]')).toBeVisible()
  await expect(region.locator('[data-qcarousel-dot="1"]')).toBeVisible()
  // no pause control without an interval
  await expect(region.locator('[data-qcarousel-toggle]')).toHaveCount(0)
  // the live region announces the first slide
  await expect(region.locator('[data-qcarousel-status]')).toHaveText('الشريحة 1 من 2')
})

test('prev, next and the dots move the visible slide and the announcement', async ({ page }) => {
  await seedCarousel(page)
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
  const region = theFrame(page)

  await region.locator('[data-qcarousel-next]').click()
  await expect(region.locator('[data-qcarousel-slide="1"]')).toBeVisible()
  await expect(region.locator('[data-qcarousel-status]')).toHaveText('الشريحة 2 من 2')
  await expect(region.locator('[data-qcarousel-dot="1"]')).toHaveAttribute('aria-current', 'true')

  // next wraps to the first
  await region.locator('[data-qcarousel-next]').click()
  await expect(region.locator('[data-qcarousel-slide="0"]')).toBeVisible()

  // prev wraps to the last
  await region.locator('[data-qcarousel-prev]').click()
  await expect(region.locator('[data-qcarousel-slide="1"]')).toBeVisible()

  // a dot jumps straight there
  await region.locator('[data-qcarousel-dot="0"]').click()
  await expect(region.locator('[data-qcarousel-slide="0"]')).toBeVisible()
  await expect(region.locator('[data-qcarousel-status]')).toHaveText('الشريحة 1 من 2')
})

test('rotation runs and the pause button stops it', async ({ page }) => {
  // the environment may default to reduced motion, which never starts
  // rotation: pin the preference explicitly so the test is deterministic
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await seedCarousel(page, 1)
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
  const region = theFrame(page)

  // the pause control precedes the rotating content
  const toggle = region.locator('[data-qcarousel-toggle]')
  await expect(toggle).toBeVisible()
  await expect(toggle).toHaveText('إيقاف')

  // it rotates on its own
  await expect(region.locator('[data-qcarousel-slide="1"]')).toBeVisible({ timeout: 3000 })

  // the pause button stops it
  await toggle.click()
  await expect(toggle).toHaveText('تشغيل')
  const statusText = await region.locator('[data-qcarousel-status]').textContent()
  await page.waitForTimeout(2000)
  await expect(region.locator('[data-qcarousel-status]')).toHaveText(statusText ?? '')
  await expect(toggle).toHaveText('تشغيل')
})

test('focus pauses rotation and does not resume it', async ({ page }) => {
  await seedCarousel(page, 1)
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
  const region = theFrame(page)

  // focus enters the carousel: rotation stops
  await region.locator('[data-qcarousel-next]').focus()
  await expect(region.locator('[data-qcarousel-status]')).toHaveText('الشريحة 1 من 2')
  await page.waitForTimeout(2000)
  await expect(region.locator('[data-qcarousel-status]')).toHaveText('الشريحة 1 من 2')
})

test('reduced motion prevents rotation from starting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seedCarousel(page, 1)
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
  const region = theFrame(page)

  await page.waitForTimeout(2000)
  await expect(region.locator('[data-qcarousel-status]')).toHaveText('الشريحة 1 من 2')
})
