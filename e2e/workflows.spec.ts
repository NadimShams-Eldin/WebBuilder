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
      JSON.stringify({ project, activePageId: 'p1', trusted: true }),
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

  await expect(page.locator('iframe')).toHaveCount(1)
  await expect(page.locator('[data-overlay="selection"]')).toHaveCount(0)
  await expect(page.frameLocator('iframe').locator('[data-qid]').first()).toBeVisible()

  await page.getByRole('button', { name: 'العودة للتحرير' }).click()
  await expect(page.locator('[data-overlay="selection"]')).toHaveCount(1)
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

test('the editor adds a block from the panel onto the canvas', async ({ page }) => {
  await seedProject(page, 'إضافة')
  await page.reload()

  const block = page.getByRole('button', { name: 'عنوان', exact: true }).first()
  const blockBox = await block.boundingBox()
  const frameBox = await page.locator('iframe').first().boundingBox()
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
