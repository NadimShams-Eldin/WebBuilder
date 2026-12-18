import { test, expect, type Page } from '@playwright/test'

/** The timeline is a mouse-first widget: the track lane was a click-only
 *  <div> and the keyframes announced themselves as sliders without moving
 *  when a key was pressed. These tests pin the keyboard path: the lane is a
 *  button that selects its track, and a keyframe slider moves with the
 *  arrow keys. */

async function seedAnimatedProject(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const project = {
      id: 'prj-timeline',
      name: 'خط زمني',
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
            style: { display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px' },
            animation: null,
            interactions: [],
            children: [
              {
                id: 'h1',
                type: 'heading',
                name: 'عنوان',
                props: { text: 'عنوان', level: 1 },
                style: {},
                animation: {
                  trigger: 'load',
                  effect: 'fade',
                  delay: 0,
                  duration: 1,
                  easing: 'ease',
                  keyframes: [
                    { at: 0, opacity: 0 },
                    { at: 0.5, opacity: 0.5 },
                    { at: 1, opacity: 1 },
                  ],
                },
                interactions: [],
                children: [],
              },
            ],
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
}

test.beforeEach(async ({ page }) => {
  await seedAnimatedProject(page)
  await page.getByRole('button', { name: 'الخط الزمني', exact: true }).click()
  await expect(page.getByRole('slider').first()).toBeVisible()
})

test('the track lane is reached with Tab and selects its track with Enter', async ({ page }) => {
  const lane = page.getByRole('button', { name: 'المسار: عنوان' })
  await expect(lane).toBeVisible()
  await expect(lane).toHaveAttribute('aria-pressed', 'false')

  const trackButton = page.getByRole('list').getByRole('button', { name: 'عنوان', exact: true })
  await expect(trackButton).toBeVisible()
  await trackButton.focus()
  await expect(trackButton).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(lane).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(lane).toHaveAttribute('aria-pressed', 'true')
})

test('the track lane also answers the space bar', async ({ page }) => {
  const lane = page.getByRole('button', { name: 'المسار: عنوان' })
  await lane.focus()
  await page.keyboard.press(' ')
  await expect(lane).toHaveAttribute('aria-pressed', 'true')
})

test('a keyframe slider moves with the arrow keys', async ({ page }) => {
  const slider = page.getByRole('slider').nth(1)
  await expect(slider).toHaveAttribute('aria-valuemin', '0')
  await expect(slider).toHaveAttribute('aria-valuemax', '100')
  await expect(slider).toHaveAttribute('aria-valuenow', '50')

  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuenow', '51')
  await page.keyboard.press('ArrowLeft')
  await expect(slider).toHaveAttribute('aria-valuenow', '50')
})

test('a keyframe slider jumps to the ends and takes bigger steps', async ({ page }) => {
  const slider = page.getByRole('slider').nth(1)
  await slider.focus()
  await page.keyboard.press('Shift+ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuenow', '55')
  await page.keyboard.press('End')
  await expect(slider).toHaveAttribute('aria-valuenow', '100')
})
