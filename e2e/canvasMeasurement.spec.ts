import { test, expect, type Page } from '@playwright/test'

/**
 * Regression net for the canvas measurement bridge. Every overlay the editor
 * draws on top of the sandboxed iframe comes from postMessage measurements, so
 * if that bridge breaks the app keeps "working" (selection, editing, saving)
 * while all eight overlays silently disappear. These tests exist so a refactor
 * of useCanvasMeasurement cannot break it quietly.
 */

async function seedCanvas(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const children = []
    for (let i = 0; i < 2; i += 1) {
      children.push({
        id: `g${i}`,
        type: 'grid',
        name: `مجموعة ${i + 1}`,
        props: {},
        style: {
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '10px',
          minHeight: '120px',
        },
        animation: null,
        interactions: [],
        children: [0, 1].map((j) => ({
          id: `p${i}_${j}`,
          type: 'text',
          name: `نص ${i + 1}-${j + 1}`,
          props: { text: `فقرة ${i + 1}-${j + 1}` },
          style: {},
          animation: null,
          interactions: [],
          children: [],
        })),
      })
    }
    children.push({
      id: 'empty1',
      type: 'flex',
      name: 'فارغ',
      props: {},
      style: { display: 'flex', minHeight: '40px' },
      animation: null,
      interactions: [],
      children: [],
    })
    const project = {
      id: 'prj-measure',
      name: 'قياس',
      version: 1,
      language: 'ar',
      theme: {
        fontFamily: 'sans-serif',
        backgroundColor: '#fff',
        textColor: '#111',
        direction: 'rtl',
      },
      pages: [
        {
          id: 'p1',
          name: 'Home',
          slug: 'index',
          root: {
            id: 'r',
            type: 'flex',
            name: 'الجذر',
            props: {},
            style: { display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px' },
            animation: null,
            interactions: [],
            children,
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

const canvas = (page: Page) => page.frameLocator('iframe:visible')

test('selecting a node draws the selection, its box model and its parent', async ({ page }) => {
  await seedCanvas(page)
  await canvas(page).locator('[data-qid="p0_0"]').first().click()

  await expect(page.locator('[data-guide="selected"]')).toBeVisible()
  await expect(page.locator('[data-guide$="-top"]').first()).toBeVisible()
  await expect(page.locator('[data-guide="parent"]').first()).toBeVisible()
  // selecting in the canvas also reveals the outline and highlights the row
  await expect(page.getByRole('button', { name: 'الطبقات' })).toHaveClass(/bg-neutral-100/)
  await expect(page.locator('[data-guide="layer-row"] div.bg-blue-50').first()).toBeVisible()
})

test('a grid container draws dividers, lines and rulers', async ({ page }) => {
  await seedCanvas(page)
  await page.getByRole('button', { name: 'شبكة الأدلة' }).first().click()
  // click the 10px column gap between the two cells: it belongs to the grid,
  // not to either text cell, so the grid is what gets selected
  const grid = canvas(page).locator('[data-qid="g0"]').first()
  const box = await grid.boundingBox()
  if (!box) throw new Error('grid frame box missing')
  await grid.click({ position: { x: Math.floor(box.width / 2), y: Math.floor(box.height / 2) } })

  await expect(page.locator('[data-guide="grid-divider"]').first()).toBeVisible()
  await expect(page.locator('[data-guide="grid-col"]').first()).toBeVisible()
  await expect(page.locator('[data-guide="ruler-h"]').first()).toBeVisible()
})

test('an empty container gets its dashed hint', async ({ page }) => {
  await seedCanvas(page)
  // the hint comes from a later measurement pass, so nudge one first
  await canvas(page).locator('[data-qid="p0_0"]').first().click()
  await expect.poll(() => page.locator('[data-guide="empty"]').count()).toBeGreaterThan(0)
})

test('hovering a node other than the selection draws the hover outline', async ({ page }) => {
  await seedCanvas(page)
  await canvas(page).locator('[data-qid="p0_0"]').first().click()
  await canvas(page).locator('[data-qid="p1_1"]').first().hover()
  await expect(page.locator('[data-guide="hover"]').first()).toBeVisible()
})

test('alt plus hovering another node draws the px readout', async ({ page }) => {
  await seedCanvas(page)
  await page.getByRole('button', { name: 'شبكة الأدلة' }).first().click()
  await canvas(page).locator('[data-qid="p0_0"]').first().click()
  await page.keyboard.down('Alt')
  await canvas(page).locator('[data-qid="p0_1"]').first().hover()

  const overlay = page.locator('[data-overlay="selection"]')
  await expect
    .poll(async () =>
      overlay.evaluate(
        (el) =>
          [...el.querySelectorAll('span')].filter((span) => /\d+px/.test(span.textContent ?? ''))
            .length,
      ),
    )
    .toBeGreaterThan(0)
  await page.keyboard.up('Alt')
})

test('dragging a track resizes it in the store and in the document', async ({ page }) => {
  await seedCanvas(page)
  await page.getByRole('button', { name: 'شبكة الأدلة' }).first().click()
  // click the 10px column gap between the two cells: it belongs to the grid,
  // not to either text cell, so the grid is what gets selected
  const grid = canvas(page).locator('[data-qid="g0"]').first()
  const gridBox = await grid.boundingBox()
  if (!gridBox) throw new Error('grid frame box missing')
  await grid.click({
    position: { x: Math.floor(gridBox.width / 2), y: Math.floor(gridBox.height / 2) },
  })

  const stored = () =>
    page.evaluate(() => {
      const raw = localStorage.getItem('qitma-project')
      if (!raw) return null
      const walk = (node: {
        style?: Record<string, string>
        children?: unknown[]
      }): string | null => {
        if (node.style?.gridTemplateColumns) return node.style.gridTemplateColumns
        for (const child of node.children ?? []) {
          const found = walk(child as never)
          if (found) return found
        }
        return null
      }
      return walk(JSON.parse(raw).project.pages[0].root)
    })

  const before = await stored()
  const divider = page.locator('[data-guide="grid-divider"]').first()
  await divider.scrollIntoViewIfNeeded()
  const box = await divider.boundingBox()
  if (!box) throw new Error('no divider to drag')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 80, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()

  await expect.poll(stored).not.toBe(before)
  await expect
    .poll(() =>
      page.evaluate(() => {
        const iframe = document.querySelector('iframe')
        return iframe ? /grid-template-columns/.test(iframe.getAttribute('srcdoc') ?? '') : false
      }),
    )
    .toBe(true)
})

test('an animation reaches the document and the timeline opens', async ({ page }) => {
  await seedCanvas(page)
  await page.getByRole('button', { name: 'الخط الزمني' }).first().click()
  await canvas(page).locator('[data-qid="p1_0"]').first().click()
  await page.getByRole('button', { name: 'إضافة حركة' }).first().click()

  await expect(page.locator('header span.font-mono').first()).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const iframe = document.querySelector('iframe')
        return iframe ? /data-qanim=/.test(iframe.getAttribute('srcdoc') ?? '') : false
      }),
    )
    .toBe(true)
})

test('the canvas context menu still opens', async ({ page }) => {
  await seedCanvas(page)
  await canvas(page).locator('[data-qid="p0_1"]').first().click({ button: 'right' })
  await expect(page.locator('[role="menu"]').first()).toBeVisible()
  await page.keyboard.press('Escape')
})

// Characterization for the useCanvasRects refactor: the four re-measure
// paths the existing net never pinned — zoom, device, preview clearing and
// selection change. Written and confirmed green before any code moved.

test('zooming re-measures the selected outline', async ({ page }) => {
  await seedCanvas(page)
  await canvas(page).locator('[data-qid="p0_0"]').first().click()
  const outline = page.locator('[data-guide="selected"]')
  await expect(outline).toBeVisible()
  const before = await outline.boundingBox()
  if (!before) throw new Error('no selection outline')

  await page.getByRole('button', { name: 'تكبير' }).first().click()
  await expect
    .poll(async () => {
      const box = await outline.boundingBox()
      return box ? Math.round(box.width) : 0
    })
    .toBeGreaterThan(Math.round(before.width) + 4)
})

test('switching the device re-measures the selection', async ({ page }) => {
  await seedCanvas(page)
  await canvas(page).locator('[data-qid="g0"]').first().click()
  const outline = page.locator('[data-guide="selected"]')
  await expect(outline).toBeVisible()
  const before = await outline.boundingBox()
  if (!before) throw new Error('no selection outline')

  await page.getByRole('button', { name: 'لوحي' }).first().click()
  await expect
    .poll(async () => {
      const box = await outline.boundingBox()
      return box ? Math.round(box.width) : Number.MAX_SAFE_INTEGER
    })
    .toBeLessThan(Math.round(before.width))
})

test('entering the live preview clears the canvas overlays', async ({ page }) => {
  await seedCanvas(page)
  await canvas(page).locator('[data-qid="p0_0"]').first().click()
  await expect(page.locator('[data-guide="selected"]')).toBeVisible()

  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.locator('[data-guide="selected"]')).toHaveCount(0)
  await expect(page.locator('[data-guide="hover"]')).toHaveCount(0)
  await expect(page.locator('[data-guide="empty"]')).toHaveCount(0)

  await page.getByRole('button', { name: 'العودة للتحرير' }).first().click()
  await expect(page.locator('[data-guide="selected"]')).toHaveCount(0)
})

test('selecting another node moves the selection outline', async ({ page }) => {
  await seedCanvas(page)
  await canvas(page).locator('[data-qid="p0_0"]').first().click()
  const outline = page.locator('[data-guide="selected"]')
  await expect(outline).toBeVisible()
  const before = await outline.boundingBox()
  if (!before) throw new Error('no selection outline')

  await canvas(page).locator('[data-qid="p1_1"]').first().click()
  await expect
    .poll(async () => {
      const box = await outline.boundingBox()
      return box ? Math.round(box.y) : -1
    })
    .not.toBe(Math.round(before.y))
})
