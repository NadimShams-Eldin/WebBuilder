import { test, expect, type Page } from '@playwright/test'

/** Seeds a project with a layout container so the guides have something to show. */
async function seedLayout(page: Page, style: Record<string, string>) {
  await page.evaluate((nextStyle) => {
    const project = {
      id: 'prj-guides',
      name: 'دلائل',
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
            style: nextStyle,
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
  }, style)
}

/** The overlay layer is aria-hidden (the canvas document is the accessible
 *  copy), so guide elements are addressed by their data attributes. */
const overlay = (page: Page) => page.locator('[data-guide="interactive"]')
const columnDivider = (page: Page) => page.locator('[data-guide="grid-divider"]').first()
const gapSlider = (page: Page) =>
  page.locator('[data-guide="interactive"] [role="slider"][aria-label="الفجوة"]')

function rootStyle(page: Page): Promise<Record<string, string>> {
  return page.evaluate(() => {
    const raw = localStorage.getItem('qitma-project')
    if (!raw) return {}
    const parsed = JSON.parse(raw) as {
      project?: { pages?: Array<{ root?: { style?: Record<string, string> } }> }
    }
    return parsed.project?.pages?.[0]?.root?.style ?? {}
  })
}

async function openAtRoot(page: Page) {
  await page.getByRole('button', { name: 'عرض', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'شبكة الأدلة' }).click()
  // click a spot that is definitely the grid itself, not the heading filling
  // the other cell: the left cell is empty in this fixture (RTL)
  const root = page.frameLocator('iframe:visible').locator('[data-qid="r"]')
  const box = await root.boundingBox()
  if (!box) throw new Error('root frame box missing')
  await root.click({ position: { x: Math.round(box.width * 0.1), y: Math.round(box.height / 2) } })
  await expect(overlay(page)).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
})

test('grid guides read the measured template and resize with the keyboard', async ({ page }) => {
  await seedLayout(page, {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '8px',
  })
  await page.reload()
  await openAtRoot(page)

  await expect(columnDivider(page)).toBeVisible()
  await expect(columnDivider(page)).toHaveAttribute('aria-label', 'تغيير عرض العمود')
  // The value comes from the measurement bridge, so wait for it to arrive.
  await expect
    .poll(async () => Number(await columnDivider(page).getAttribute('aria-valuenow')))
    .toBeGreaterThan(100)
  const measured = await columnDivider(page).getAttribute('aria-valuenow')
  if (!measured) throw new Error('no measured column width')

  // The measured gap reaches the gap slider. camelCase property names return
  // nothing from getComputedStyle, so the bridge has to translate them.
  await expect(gapSlider(page)).toHaveAttribute('aria-valuenow', '8')

  await columnDivider(page).focus()
  // The arrow key previews the resize inside the canvas document.
  const canvasTemplate = () =>
    page
      .frameLocator('iframe:visible')
      .locator('[data-qid]')
      .first()
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns)
  const beforeKeys = await canvasTemplate()
  await page.keyboard.press('ArrowRight')
  await expect.poll(canvasTemplate).not.toBe(beforeKeys)
})

test('grid track controls add and remove tracks', async ({ page }) => {
  await seedLayout(page, {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '8px',
  })
  await page.reload()
  await openAtRoot(page)

  await page.locator('[aria-label="إضافة عمود"]').click()
  await expect.poll(async () => (await rootStyle(page)).gridTemplateColumns).toContain('repeat(3')

  await page.locator('[aria-label="إزالة عمود"]').click()
  await expect.poll(async () => (await rootStyle(page)).gridTemplateColumns).toContain('repeat(2')
})

test('grid gap drag commits the column and row longhand gaps', async ({ page }) => {
  await seedLayout(page, {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '8px',
  })
  await page.reload()
  await openAtRoot(page)

  await expect(gapSlider(page)).toHaveAttribute('aria-valuenow', '8')
  // the canvas can start scrolled out of view at narrow widths: bring the
  // handle on-screen before measuring and dragging it
  await gapSlider(page).scrollIntoViewIfNeeded()
  const box = await gapSlider(page).boundingBox()
  if (!box) throw new Error('no gap slider box')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 40, { steps: 12 })
  await page.mouse.up()

  // A grid commits the two longhands (one value per axis), not the gap
  // shorthand: that is why an earlier probe concluded nothing was written.
  await expect.poll(async () => (await rootStyle(page)).columnGap).toBe('68px')
  await expect.poll(async () => (await rootStyle(page)).rowGap).toBe('48px')
  // The committed longhands reach the rendered canvas document.
  await expect
    .poll(() =>
      page
        .frameLocator('iframe:visible')
        .locator('[data-qid]')
        .first()
        .evaluate((el) => getComputedStyle(el).columnGap),
    )
    .toBe('68px')
})

test('flex gap drag commits the gap shorthand', async ({ page }) => {
  await seedLayout(page, { display: 'flex', gap: '8px' })
  await page.reload()
  await openAtRoot(page)

  await expect(gapSlider(page)).toHaveAttribute('aria-valuenow', '8')
  // the canvas can start scrolled out of view at narrow widths: bring the
  // handle on-screen before measuring and dragging it
  await gapSlider(page).scrollIntoViewIfNeeded()
  const box = await gapSlider(page).boundingBox()
  if (!box) throw new Error('no gap slider box')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 12 })
  await page.mouse.up()

  await expect.poll(async () => (await rootStyle(page)).gap).toBe('68px')
})

test('flex guides offer the justify presets and commit the choice', async ({ page }) => {
  await seedLayout(page, { display: 'flex', gap: '8px' })
  await page.reload()
  await openAtRoot(page)

  const panel = page.locator('[data-guide="flex-guides"]')
  await expect(panel).toBeVisible()
  await expect(panel.locator('[aria-label="center"]').first()).toBeVisible()

  await panel.locator('[aria-label="space-between"]').click()
  await expect.poll(async () => (await rootStyle(page)).justifyContent).toBe('space-between')
})
