import { test, expect, type Page } from '@playwright/test'

/** End-to-end proof that the design tokens work in the running app: a value
 *  written in the inspector attaches its token signal, editing the step in the
 *  visual manager propagates to the tagged node only, a color added in the
 *  manager survives a reload, a registered font asset emits a face rule in the
 *  page head, and a default design emits no head at all. */

const STORAGE_KEY = 'qitma-project'
const storedProject = (page: Page) => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)

const canvas = (page: Page) => page.frameLocator('iframe')

/** The computed paddings of every button in the canvas document. */
async function buttonPaddings(page: Page): Promise<string[]> {
  return canvas(page)
    .locator('button')
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).padding))
}

/** The markup of the canvas document's head: the main stylesheet is linked in
 *  preview, so the design head is one of several style elements inside it. */
const canvasHead = (page: Page) => canvas(page).locator('head').innerHTML()

async function enterPreview(page: Page) {
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
}

/** Seed a project with one container holding two plain buttons: b1 will have
 *  its padding written on-scale (a token signal attaches), b2 off-scale
 *  (no signal, so a step edit must not touch it). */
async function seedTwoButtons(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const project = {
      id: 'prj-design',
      name: 'تصميم',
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
            style: { display: 'flex', gap: '8px' },
            animation: null,
            interactions: [],
            children: [
              {
                id: 'b1',
                type: 'button',
                name: 'b1',
                props: { text: 'أول' },
                style: {},
                animation: null,
                interactions: [],
                children: [],
              },
              {
                id: 'b2',
                type: 'button',
                name: 'b2',
                props: { text: 'ثانٍ' },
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

/** The style of a seeded node as persisted, or null when it is not found. */
async function nodeStyleOf(page: Page, qid: string) {
  return page.evaluate((id) => {
    const raw = localStorage.getItem('qitma-project')
    if (!raw) return null
    const walk = (node: {
      id?: string
      style?: Record<string, string>
      children?: unknown[]
    }): Record<string, string> | null => {
      if (node.id === id) return node.style ?? null
      for (const child of node.children ?? []) {
        const found = walk(child as never)
        if (found) return found
      }
      return null
    }
    return walk(JSON.parse(raw).project.pages[0].root)
  }, qid)
}

/** Select a node through the layer tree. The canvas keeps a floating selection
 *  toolbar over the selected node, which can overlap a sibling and swallow a
 *  sibling click; the tree rows are plain buttons in the app shell. The panel
 *  header is the proof the selection landed on the intended node. */
async function selectNode(page: Page, qid: string) {
  await page.getByRole('button', { name: 'الطبقات' }).click()
  await page.getByRole('button', { name: `B ${qid}`, exact: true }).click()
  await expect(page.getByText(new RegExp(`^${qid} · `))).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('a spacing step edit propagates to the tagged node only', async ({ page }) => {
  await seedTwoButtons(page)

  // b1: padding exactly on the space-4 step (1rem) — a signal attaches
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  await page.getByRole('textbox', { name: 'الحشو' }).fill('1rem')
  await expect.poll(async () => (await nodeStyleOf(page, 'b1'))?.padding).toBe('1rem')

  // b2: padding off-scale (3px) — no signal
  await selectNode(page, 'b2')
  await page.getByRole('textbox', { name: 'الحشو' }).fill('3px')
  await expect.poll(async () => (await nodeStyleOf(page, 'b2'))?.padding).toBe('3px')

  // edit the step in the design manager
  await page.getByRole('button', { name: 'الرموز التصميمية' }).click()
  await page.getByRole('combobox', { name: 'خطوة المسافة' }).selectOption('4')
  await page.getByRole('textbox', { name: 'قيمة المسافة' }).fill('2rem')
  await page.getByRole('button', { name: 'تعديل' }).first().click()

  await enterPreview(page)
  // the canvas document rebuild is debounced, so the rendered page lags the
  // store by up to ~800ms: wait for the rendered result, not a timeout
  await expect
    .poll(
      async () => {
        const paddings = await buttonPaddings(page)
        return paddings.includes('32px') && paddings.includes('3px')
      },
      { timeout: 5000 },
    )
    .toBe(true)
  const paddings = await buttonPaddings(page)
  expect(paddings).toContain('32px') // the tagged node followed the step
  expect(paddings).toContain('3px') // the untagged node kept its value
})

test('a color added in the manager survives a reload', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الرموز التصميمية' }).click()

  await page.getByRole('textbox', { name: 'اسم اللون' }).fill('mycolor')
  await page.locator('input[type="color"]').fill('#3b82f6')
  await page.getByRole('button', { name: 'إضافة' }).click()

  // the design lives in the project object, so it persists with the autosave
  await expect.poll(async () => (await storedProject(page)) ?? '').toContain('mycolor-500')

  await page.reload()
  const stored = await storedProject(page)
  expect(stored).toContain('mycolor-500')
  expect(stored).toContain('#3b82f6')
})

test('a registered font asset emits a face rule in the page head', async ({ page }) => {
  await seedTwoButtons(page)

  // upload a font asset through the assets tab of the right panel (the bytes
  // are synthetic — what is pinned here is the face rule, not a real font)
  await page.getByRole('button', { name: 'الأصول', exact: true }).click()
  const chooser = page.waitForEvent('filechooser')
  await page.getByText('رفع صورة', { exact: true }).click()
  const picker = await chooser
  await picker.setFiles({
    name: 'test.woff2',
    mimeType: 'font/woff2',
    buffer: Buffer.from('wOFF2-synthetic'),
  })
  await expect(page.getByText('test.woff2')).toBeVisible()

  // register it in the design manager and read the head in the preview
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الرموز التصميمية' }).click()
  await page.getByRole('radio', { name: 'test.woff2' }).check()
  await page.getByRole('button', { name: 'تسجيل' }).click()

  await enterPreview(page)
  // the canvas document rebuild is debounced: wait for the rebuilt head
  await expect.poll(async () => canvasHead(page), { timeout: 5000 }).toContain('@font-face')
  const head = await canvasHead(page)
  expect(head).toContain('data:font/woff2;base64,')
  expect(head).toContain('font-family: test') // the family derived from the file name
})

test('a default design emits no head', async ({ page }) => {
  await seedTwoButtons(page)
  await enterPreview(page)
  // read the head only after the preview document has rebuilt with the page
  await expect(canvas(page).locator('[data-qid="b1"]')).toBeVisible({ timeout: 5000 })
  const head = await canvasHead(page)
  expect(head).not.toContain('@font-face')
  expect(head).not.toContain(':root {')
})
