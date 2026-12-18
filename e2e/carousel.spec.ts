import { test, expect, type Page } from '@playwright/test'

/** End-to-end proof that the carousel works in the running app: the rendered
 *  structure, the prev/next/dot navigation, the live region, and the pause
 *  control when rotation is on. */

const STORAGE_KEY = 'qitma-project'

const canvas = (page: Page) => page.frameLocator('iframe:visible')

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
      localStorage.setItem(
        key,
        JSON.stringify({ project, activePageId: 'p1', trusted: true, trustVersion: 1 }),
      )
    },
    { key: STORAGE_KEY, seconds: interval },
  )
  await page.reload()
  await expect(page.locator('iframe:visible')).toBeVisible()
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

test('the pause button stops and starts rotation, and its label tells the truth', async ({
  page,
}) => {
  // the environment may default to reduced motion, which never starts
  // rotation: pin the preference explicitly so the test is deterministic
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await seedCarousel(page, 1)
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
  const region = theFrame(page)
  const toggle = region.locator('[data-qcarousel-toggle]')

  // rotation runs and the button says Pause
  await expect(region.locator('[data-qcarousel-slide="1"]')).toBeVisible({ timeout: 3000 })
  await expect(toggle).toHaveText('إيقاف')

  // the click focuses the button first (which pauses rotation), so this press
  // resumes — and the label stays Pause because motion is on again
  await toggle.click()
  await expect(toggle).toHaveText('إيقاف')

  // the next press stops it: the label says Play and the slide holds still
  await toggle.click()
  await expect(toggle).toHaveText('تشغيل')
  const held = await region.locator('[data-qcarousel-status]').textContent()
  await page.waitForTimeout(2000)
  await expect(region.locator('[data-qcarousel-status]')).toHaveText(held ?? '')
})

test('focus pauses rotation, the pause button tells the truth, and one press resumes', async ({
  page,
}) => {
  // the environment pins reduced motion by default, which never starts
  // rotation: pin the preference explicitly so the pause is provable
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await seedCarousel(page, 1)
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
  const region = theFrame(page)
  const toggle = region.locator('[data-qcarousel-toggle]')
  const status = region.locator('[data-qcarousel-status]')

  // rotation is running before the focus
  await expect(region.locator('[data-qcarousel-slide="1"]')).toBeVisible({ timeout: 3000 })
  await expect(toggle).toHaveText('إيقاف')

  // focus enters: rotation stops AND the button reports it
  await region.locator('[data-qcarousel-next]').focus()
  await expect(toggle).toHaveText('تشغيل')
  const held = await status.textContent()
  await page.waitForTimeout(2000)
  await expect(status).toHaveText(held ?? '')
  await expect(toggle).toHaveText('تشغيل')

  // leaving focus does not resume it, and ONE press of the rotation control does
  await region.locator('[data-qcarousel-next]').blur()
  await page.waitForTimeout(1200)
  await expect(status).toHaveText(held ?? '')
  await toggle.click()
  await expect(toggle).toHaveText('إيقاف')
  await expect(status).not.toHaveText(held ?? '')
})

test('hover pauses rotation and the button reports it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await seedCarousel(page, 1)
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
  const region = theFrame(page)
  const toggle = region.locator('[data-qcarousel-toggle]')
  const status = region.locator('[data-qcarousel-status]')

  await expect(region.locator('[data-qcarousel-slide="1"]')).toBeVisible({ timeout: 3000 })
  await region.hover()
  await expect(toggle).toHaveText('تشغيل')
  const held = await status.textContent()
  await page.waitForTimeout(1500)
  await expect(status).toHaveText(held ?? '')
})

test('the live region is off while rotating and polite at rest', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await seedCarousel(page, 1)
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
  const status = theFrame(page).locator('[data-qcarousel-status]')

  // rotation on its own: the region is silent
  await expect(status).toHaveAttribute('aria-live', 'off')
  await expect(theFrame(page).locator('[data-qcarousel-slide="1"]')).toBeVisible({ timeout: 3000 })

  // the first press resumes (the focus that precedes it already paused), the
  // second stops it: the region announces the held slide
  const toggle = theFrame(page).locator('[data-qcarousel-toggle]')
  await toggle.click()
  await expect(toggle).toHaveText('إيقاف')
  await expect(status).toHaveAttribute('aria-live', 'off')
  await toggle.click()
  await expect(toggle).toHaveText('تشغيل')
  await expect(status).toHaveAttribute('aria-live', 'polite')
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

test('inserting a carousel from the palette adds the node', async ({ page }) => {
  await seedCarousel(page)
  // the right panel's blocks tab lists the new block by its label
  await page.getByRole('button', { name: 'القطع', exact: true }).click()
  await page.getByRole('button', { name: 'كاروسيل', exact: true }).click()
  // the layer tree shows the inserted node by its default name (the container
  // badge is a C, and a parent row carries its child count)
  await page.getByRole('button', { name: 'الطبقات' }).click()
  await expect(page.getByRole('button', { name: /^C شرائح/ }).last()).toBeVisible()
})

test('the interval field edits the rotation and persists', async ({ page }) => {
  await seedCarousel(page)
  // select the seeded carousel through the layer tree (a container row)
  await page.getByRole('button', { name: 'الطبقات' }).click()
  await page.getByRole('button', { name: /^C معرض/ }).click()
  // the left panel's header proves the selection (the status bar echoes it)
  await expect(page.getByText('معرض · كاروسيل').first()).toBeVisible()

  // the content tab carries the interval field
  await page.getByRole('button', { name: 'المحتوى', exact: true }).click()
  const field = page.getByRole('spinbutton', { name: 'فاصل التدوير (ثوانٍ)' })
  await expect(field).toBeVisible()
  await expect(field).toHaveValue('')

  // setting it persists and the preview grows the pause control
  await field.fill('5')
  await expect
    .poll(async () => (await page.evaluate(() => localStorage.getItem('qitma-project'))) ?? '')
    .toContain('"interval":5')

  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
  await expect(theFrame(page).locator('[data-qcarousel-toggle]')).toBeVisible()
})

test('the canvas shows the first slide only', async ({ page }) => {
  await seedCarousel(page)
  await expect(canvas(page).locator('[data-qcarousel-slide="0"]')).toBeVisible()
  await expect(canvas(page).locator('[data-qcarousel-slide="1"]')).toBeHidden()
})
