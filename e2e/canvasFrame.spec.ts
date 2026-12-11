import { test, expect, type Page } from '@playwright/test'

/** Characterization for the Canvas split: the frame-level behaviors the
 *  measurement net never pinned — the device switch resizes the iframe, the
 *  zoom transform scales it, and a right-click on the canvas background (not
 *  on a node) opens the page menu. Confirmed green on the unchanged component
 *  before anything moved. */

async function seedCanvas(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const project = {
      id: 'prj-frame',
      name: 'إطار',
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
            style: { padding: '16px' },
            animation: null,
            interactions: [],
            children: [
              {
                id: 'c1',
                type: 'heading',
                name: 'h1',
                props: { text: 'عنوان', level: 1 },
                style: {},
                animation: null,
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
      JSON.stringify({ project, activePageId: 'p1', trusted: true }),
    )
  })
  await page.reload()
  await expect(page.locator('iframe').first()).toBeVisible()
}

test('switching the device resizes the frame and restores it', async ({ page }) => {
  await seedCanvas(page)
  const frame = page.locator('iframe').first()
  await expect(frame).toHaveAttribute('data-width', '1280')

  // the toolbar steps through devices with prev/next buttons whose titles name
  // the neighbouring device, so the chain walks desktop → tablet → phone → back
  await page.getByRole('button', { name: 'لوحي' }).click()
  await expect(frame).toHaveAttribute('data-width', '768')

  // the phone width now comes from the design's screen scale (sm = 40rem =
  // 640px), not the fixed 390px — the owner's decision with phase two
  await page.getByRole('button', { name: 'هاتف' }).click()
  await expect(frame).toHaveAttribute('data-width', '640')

  await page.getByRole('button', { name: 'لوحي' }).click()
  await expect(frame).toHaveAttribute('data-width', '768')

  await page.getByRole('button', { name: 'حاسوب' }).click()
  await expect(frame).toHaveAttribute('data-width', '1280')
})

test('zooming scales the frame without resizing the document width', async ({ page }) => {
  await seedCanvas(page)
  const wrapper = page.locator('iframe').first().locator('..')
  const before = await wrapper.evaluate((el) => el.style.transform)
  await page.getByRole('button', { name: 'تكبير' }).click()
  await expect.poll(() => wrapper.evaluate((el) => el.style.transform)).not.toBe(before)
  // the document itself keeps its width; only the wrapper scales
  await expect(page.locator('iframe').first()).toHaveAttribute('data-width', '1280')
})

test('right-clicking the page root in the canvas opens its menu', async ({ page }) => {
  await seedCanvas(page)
  // right-click inside the root container's padding, away from the heading, so
  // the target is the root node itself. The box is read through a frame
  // locator, which waits for the srcdoc frame: a bare frames().find() raced the
  // frame's attach and failed in CI while passing locally.
  const box = await page.frameLocator('iframe').locator('[data-qid="r"]').boundingBox()
  if (!box) throw new Error('no root box')
  await page.mouse.click(box.x + box.width - 10, box.y + box.height - 6, { button: 'right' })
  await expect(page.getByRole('menu').first()).toBeVisible()
  await page.keyboard.press('Escape')
})
