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
      JSON.stringify({ project, activePageId: 'p1', trusted: true, trustVersion: 1 }),
    )
  })
  await page.reload()
  await expect(page.locator('iframe:visible')).toBeVisible()
}

test('switching the device resizes the frame and restores it', async ({ page }) => {
  await seedCanvas(page)
  const frame = page.locator('iframe:visible')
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
  const wrapper = page.locator('iframe:visible').locator('..')
  const before = await wrapper.evaluate((el) => el.style.transform)
  await page.getByRole('button', { name: 'تكبير' }).click()
  await expect.poll(() => wrapper.evaluate((el) => el.style.transform)).not.toBe(before)
  // the document itself keeps its width; only the wrapper scales
  await expect(page.locator('iframe:visible')).toHaveAttribute('data-width', '1280')
})

test('right-clicking the page root in the canvas opens its menu', async ({ page }) => {
  await seedCanvas(page)
  // right-click inside the root container's padding, away from the heading, so
  // the target is the root node itself. The box is read through a frame
  // locator, which waits for the srcdoc frame: a bare frames().find() raced the
  // frame's attach and failed in CI while passing locally.
  const box = await page.frameLocator('iframe:visible').locator('[data-qid="r"]').boundingBox()
  if (!box) throw new Error('no root box')
  await page.mouse.click(box.x + box.width - 10, box.y + box.height - 6, { button: 'right' })
  await expect(page.getByRole('menu').first()).toBeVisible()
  await page.keyboard.press('Escape')
})

test('should use the selected device viewport in the live preview', async ({ page }) => {
  await seedCanvas(page)
  await page.getByRole('button', { name: 'لوحي' }).click()
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()

  const previewFrame = page.locator('iframe[data-kind="preview"]')
  const preview = page.frameLocator('iframe[data-kind="preview"]')
  await expect(preview.locator('html')).toBeVisible()
  await expect(previewFrame).toHaveCSS('width', '768px')
  await expect
    .poll(() =>
      preview.locator('html').evaluate((html) => html.ownerDocument.defaultView?.innerWidth ?? 0),
    )
    .toBe(768)

  await page.getByRole('button', { name: 'العودة للتحرير' }).first().click()
  await page.getByRole('button', { name: 'هاتف' }).click()
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()

  await expect(previewFrame).toHaveCSS('width', '640px')
  await expect
    .poll(() =>
      preview.locator('html').evaluate((html) => html.ownerDocument.defaultView?.innerWidth ?? 0),
    )
    .toBe(640)
})

test('should keep the wide live preview reachable by horizontal scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 720 })
  await seedCanvas(page)
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()

  const canvasArea = page.locator('main')
  const previewFrame = page.locator('iframe[data-kind="preview"]')
  await expect(previewFrame).toHaveCSS('width', '1280px')
  await expect
    .poll(() => canvasArea.evaluate((area) => area.scrollWidth > area.clientWidth))
    .toBe(true)

  const bounds = await canvasArea.evaluate((area) => {
    const rect = area.getBoundingClientRect()
    const style = getComputedStyle(area)
    const maxScrollLeft = area.scrollWidth - area.clientWidth
    return {
      contentLeft: rect.left + Number.parseFloat(style.paddingLeft),
      contentRight: rect.right - Number.parseFloat(style.paddingRight),
      direction: style.direction,
      endScrollLeft: style.direction === 'rtl' ? -maxScrollLeft : maxScrollLeft,
    }
  })

  const initialFrame = await previewFrame.boundingBox()
  expect(initialFrame).not.toBeNull()
  if (bounds.direction === 'rtl') {
    expect((initialFrame?.x ?? 0) + (initialFrame?.width ?? 0)).toBeLessThanOrEqual(
      bounds.contentRight + 1,
    )
  } else {
    expect(initialFrame?.x ?? 0).toBeGreaterThanOrEqual(bounds.contentLeft - 1)
  }

  await canvasArea.evaluate((area, endScrollLeft) => {
    area.scrollLeft = endScrollLeft
  }, bounds.endScrollLeft)
  await expect.poll(() => canvasArea.evaluate((area) => area.scrollLeft)).toBe(bounds.endScrollLeft)

  const finalFrame = await previewFrame.boundingBox()
  expect(finalFrame).not.toBeNull()
  if (bounds.direction === 'rtl') {
    expect(finalFrame?.x ?? 0).toBeGreaterThanOrEqual(bounds.contentLeft - 1)
  } else {
    expect((finalFrame?.x ?? 0) + (finalFrame?.width ?? 0)).toBeLessThanOrEqual(
      bounds.contentRight + 1,
    )
  }
})
