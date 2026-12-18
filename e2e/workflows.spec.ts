import { test, expect, type Page } from '@playwright/test'

async function seedProject(page: Page, name: string) {
  await page.evaluate((projectName) => {
    const project = {
      id: 'prj-flow',
      name: projectName,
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
  }, name)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
})

test('preview mode keeps the canvas and drops the editor overlay', async ({ page }) => {
  await seedProject(page, 'معاينة')
  await page.reload()
  await page.getByRole('button', { name: 'عرض', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'معاينة حية' }).click()

  await expect(page.locator('iframe')).toHaveCount(2)
  await expect(page.locator('[data-overlay="selection"]')).toHaveCount(0)
  await expect(page.frameLocator('iframe:visible').locator('[data-qid]').first()).toBeVisible()

  await page.getByRole('button', { name: 'العودة للتحرير' }).click()
  await expect(page.locator('[data-overlay="selection"]')).toHaveCount(1)
})

test('a page link navigates the live preview to the other page', async ({ page }) => {
  await page.reload()
  await page.getByRole('button', { name: 'عرض', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'معاينة حية' }).click()

  const preview = page.frameLocator('iframe[data-kind="preview"]')
  await preview.getByRole('link', { name: 'الأصول', exact: true }).first().click()

  await expect(preview.getByRole('heading', { name: 'الأصول الأولية' })).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = localStorage.getItem('qitma-project')
        if (!raw) return null
        const session = JSON.parse(raw) as {
          activePageId: string
          project: { pages: Array<{ id: string; name: string }> }
        }
        const about = session.project.pages.find((item) => item.name === 'الأصول')
        return about && session.activePageId === about.id ? 'active' : session.activePageId
      }),
    )
    .toBe('active')
})

test('exporting the site downloads a zip archive', async ({ page }) => {
  await seedProject(page, 'تصدير')
  await page.reload()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'ملف', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'تصدير ويب' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/\.zip$/)
  const stream = await file.createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(chunk as Buffer)
  const bytes = Buffer.concat(chunks)
  expect(bytes.length).toBeGreaterThan(100)
  expect(bytes.subarray(0, 2).toString('latin1')).toBe('PK')
})

test('importing a broken file keeps the current project and reports why', async ({ page }) => {
  await seedProject(page, 'الأصلي')
  await page.reload()

  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'ملف', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'استيراد JSON' }).click()
  const picker = await chooser
  await picker.setFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{ not json'),
  })

  await expect(page.getByText('ملف JSON غير صالح')).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = localStorage.getItem('qitma-project')
        if (!raw) return ''
        return (JSON.parse(raw) as { project?: { name?: string } }).project?.name ?? ''
      }),
    )
    .toBe('الأصلي')
})

test('a row dragged from the outline onto the canvas moves in the tree', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const project = {
      id: 'prj-drag',
      name: 'سحب',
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
            style: { display: 'flex', flexDirection: 'column', gap: '14px', padding: '24px' },
            animation: null,
            interactions: [],
            children: [
              {
                id: 'a1',
                type: 'text',
                name: 'أول',
                props: { text: 'نص أول' },
                style: {},
                animation: null,
                interactions: [],
                children: [],
              },
              {
                id: 'a2',
                type: 'text',
                name: 'ثانٍ',
                props: { text: 'نص ثانٍ' },
                style: {},
                animation: null,
                interactions: [],
                children: [],
              },
              {
                id: 'a3',
                type: 'text',
                name: 'ثالث',
                props: { text: 'نص ثالث' },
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
  await page.waitForTimeout(1500)

  const childIds = () =>
    page.evaluate(() => {
      const raw = localStorage.getItem('qitma-project')
      if (!raw) return []
      return JSON.parse(raw).project.pages[0].root.children.map((child: { id: string }) => child.id)
    })

  // dragging starts in the shell (the outline), because the canvas document is
  // sandboxed and cannot start a drag itself
  await page.getByRole('button', { name: 'الطبقات' }).first().click()
  await expect(page.locator('[data-guide="layer-row"]').first()).toBeVisible()

  const row = page.locator('[data-guide="layer-row"] button[class*="cursor-grab"]').nth(1)
  const rowBox = await row.boundingBox()
  const canvasBox = await page.locator('iframe:visible').boundingBox()
  if (!rowBox || !canvasBox) throw new Error('missing drag handles')

  await page.mouse.move(rowBox.x + rowBox.width / 2, rowBox.y + rowBox.height / 2)
  await page.mouse.down()
  for (let step = 1; step <= 12; step += 1) {
    await page.mouse.move(
      rowBox.x + ((canvasBox.x + canvasBox.width / 2 - rowBox.x) * step) / 12,
      rowBox.y + ((canvasBox.y + canvasBox.height / 2 - rowBox.y) * step) / 12,
    )
    await page.waitForTimeout(30)
  }
  // the drop indicator is drawn while dragging
  await expect(page.locator('[data-guide="drop"]').first()).toBeVisible()
  await page.mouse.up()

  // the first child is now last: the pointer landed below all three nodes
  await expect.poll(childIds).toEqual(['a2', 'a3', 'a1'])
})

test('a row dropped over a canvas node lands beside it, not at the root end', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const project = {
      id: 'prj-precise',
      name: 'دقيق',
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
            style: { display: 'flex', flexDirection: 'column', gap: '14px', padding: '24px' },
            animation: null,
            interactions: [],
            children: [
              {
                id: 'a1',
                type: 'text',
                name: 'أول',
                props: { text: 'نص أول' },
                style: {},
                animation: null,
                interactions: [],
                children: [],
              },
              {
                id: 'a2',
                type: 'text',
                name: 'ثانٍ',
                props: { text: 'نص ثانٍ' },
                style: {},
                animation: null,
                interactions: [],
                children: [],
              },
              {
                id: 'a3',
                type: 'text',
                name: 'ثالث',
                props: { text: 'نص ثالث' },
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
  await page.waitForTimeout(1500)

  const childIds = () =>
    page.evaluate(() => {
      const raw = localStorage.getItem('qitma-project')
      if (!raw) return []
      return JSON.parse(raw).project.pages[0].root.children.map((child: { id: string }) => child.id)
    })

  // dragging starts in the shell (the outline), because the canvas document is
  // sandboxed and cannot start a drag itself
  await page.getByRole('button', { name: 'الطبقات' }).first().click()
  await expect(page.locator('[data-guide="layer-row"]').first()).toBeVisible()

  // the last row (a3) dragged onto the FIRST node's top quarter: moving a3
  // before a1 is a real reorder — a drop that simply appended to the root
  // would leave the order untouched, which is what made this invisible before
  const row = page.locator('[data-guide="layer-row"] button[class*="cursor-grab"]').nth(3)
  const rowBox = await row.boundingBox()
  // the target is the first text node's top quarter, read inside the frame:
  // the canvas document is sandboxed, but its boxes are still measurable
  const target = await page.frameLocator('iframe:visible').locator('[data-qid="a1"]').boundingBox()
  if (!rowBox || !target) throw new Error('missing drag handles')

  const aim = { x: target.x + target.width / 2, y: target.y + target.height * 0.25 }

  await page.mouse.move(rowBox.x + rowBox.width / 2, rowBox.y + rowBox.height / 2)
  await page.mouse.down()
  for (let step = 1; step <= 12; step += 1) {
    await page.mouse.move(
      rowBox.x + ((aim.x - rowBox.x) * step) / 12,
      rowBox.y + ((aim.y - rowBox.y) * step) / 12,
    )
    await page.waitForTimeout(30)
  }
  // the drop indicator is drawn while dragging, at the measured placement
  await expect(page.locator('[data-guide="drop"]').first()).toBeVisible()
  // the hit-test answer arrives over the bridge: let it land before the drop
  await page.waitForTimeout(150)
  await page.mouse.up()

  // the moved node landed BEFORE a1. The sandbox's old fallback (drop inside
  // the root) would have appended it at the end — ['a1', 'a2', 'a3'], i.e. no
  // visible change — which is exactly the blind spot the first canvas-drop
  // test had.
  await expect.poll(childIds).toEqual(['a3', 'a1', 'a2'])
})

test('an rtl layout with an English project keeps its own language', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const project = {
      id: 'prj-lang',
      name: 'لغة',
      version: 1,
      language: 'en',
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
            type: 'container',
            name: 'root',
            props: {},
            style: {},
            animation: null,
            interactions: [],
            children: [
              {
                id: 'h1',
                type: 'heading',
                name: 'title',
                props: { text: 'Hello', level: 1 },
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

  // the canvas document carries the project's language, not the layout's
  const html = await page.frameLocator('iframe:visible').locator('html').getAttribute('lang')
  expect(html).toBe('en')
  await expect(page.frameLocator('iframe:visible').locator('html')).toHaveAttribute('dir', 'rtl')

  // the same rule in the live preview
  await page.getByRole('button', { name: 'عرض', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'معاينة حية' }).click()
  const previewLang = await page.frameLocator('iframe:visible').locator('html').getAttribute('lang')
  expect(previewLang).toBe('en')
})

test('the editor adds a block from the panel onto the canvas', async ({ page }) => {
  await seedProject(page, 'إضافة')
  await page.reload()

  const block = page.getByRole('button', { name: 'عنوان', exact: true }).first()
  const blockBox = await block.boundingBox()
  const frameBox = await page.locator('iframe:visible').boundingBox()
  expect(blockBox).not.toBeNull()
  expect(frameBox).not.toBeNull()

  const start = { x: blockBox!.x + blockBox!.width / 2, y: blockBox!.y + blockBox!.height / 2 }
  const end = { x: frameBox!.x + frameBox!.width / 2, y: frameBox!.y + frameBox!.height / 2 }

  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  for (let step = 1; step <= 8; step += 1) {
    await page.mouse.move(
      start.x + ((end.x - start.x) * step) / 8,
      start.y + ((end.y - start.y) * step) / 8,
    )
  }
  await page.mouse.up()

  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = localStorage.getItem('qitma-project')
        if (!raw) return 0
        const parsed = JSON.parse(raw) as {
          project?: { pages?: Array<{ root?: { children?: unknown[] } }> }
        }
        return parsed.project?.pages?.[0]?.root?.children?.length ?? 0
      }),
    )
    .toBeGreaterThan(1)
})
