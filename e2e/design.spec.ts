import { test, expect, type Page } from '@playwright/test'

/** End-to-end proof that the design tokens work in the running app: a value
 *  written in the inspector attaches its token signal, editing the step in the
 *  visual manager propagates to the tagged node only — on the same page and
 *  across pages — a color added in the manager survives a reload, a registered
 *  font asset emits a face rule in the page head, and a default design emits
 *  no head at all. */

const STORAGE_KEY = 'qitma-project'
const storedProject = (page: Page) => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)

const canvas = (page: Page) => page.frameLocator('iframe:visible')

/** The computed paddings of every button in the canvas document. Returns null
 *  when the frame is mid-rebuild (its execution context was destroyed), so a
 *  poll can retry instead of failing on the navigation that is expected here. */
async function buttonPaddings(page: Page): Promise<string[] | null> {
  try {
    return await canvas(page)
      .locator('button')
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).padding))
  } catch {
    return null
  }
}

/** Waits for the preview document to have rebuilt: a node is visible, so the
 *  paddings read afterwards are the rendered page's, not a stale one. */
const previewReady = (page: Page) =>
  expect(canvas(page).locator('[data-qid]').first()).toBeVisible({ timeout: 5000 })

/** Polls the rendered paddings for the expected pair, surviving rebuilds. */
async function expectPaddings(page: Page, expected: string[]) {
  await expect
    .poll(
      async () => {
        const paddings = await buttonPaddings(page)
        return paddings !== null && expected.every((value) => paddings.includes(value))
      },
      { timeout: 5000 },
    )
    .toBe(true)
}

/** The markup of the canvas document's head: the main stylesheet is linked in
 *  preview, so the design head is one of several style elements inside it. */
const canvasHead = (page: Page) => canvas(page).locator('head').innerHTML()

async function enterPreview(page: Page) {
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()
  await expect(page.getByRole('button', { name: 'العودة للتحرير' }).first()).toBeVisible()
}

/** Seed a project with two pages, each holding plain buttons: page 1 has b1
 *  (written on-scale, a signal attaches) and b4 (off-scale, no signal); page 2
 *  has b2 (on-scale) and b3 (off-scale). The second page is what proves a step
 *  edit propagates across pages: a single-page seed cannot see the defect. */
async function seedTwoButtons(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const button = (id: string, text: string) => ({
      id,
      type: 'button',
      name: id,
      props: { text },
      style: {},
      animation: null,
      interactions: [],
      children: [],
    })
    const root = (id: string, children: unknown[]) => ({
      id,
      type: 'container',
      name: 'root',
      props: {},
      style: { display: 'flex', gap: '8px' },
      animation: null,
      interactions: [],
      children,
    })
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
          root: root('r', [button('b1', 'أول'), button('b4', 'رابع')]),
        },
        {
          id: 'p2',
          name: 'Home 2',
          slug: 'index-2',
          root: root('r2', [button('b2', 'ثانٍ'), button('b3', 'ثالث')]),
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

/** The style of a seeded node as persisted (any page), or null when missing. */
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
    for (const page of JSON.parse(raw).project.pages) {
      const found = walk(page.root)
      if (found) return found
    }
    return null
  }, qid)
}

/** Switch the active page through the page tabs. */
async function switchPage(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click()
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

  // b4: padding off-scale (3px) — no signal
  await selectNode(page, 'b4')
  await page.getByRole('textbox', { name: 'الحشو' }).fill('3px')
  await expect.poll(async () => (await nodeStyleOf(page, 'b4'))?.padding).toBe('3px')

  // edit the step in the design manager
  await page.getByRole('button', { name: 'الرموز التصميمية' }).click()
  await page.getByRole('combobox', { name: 'خطوة المسافة' }).selectOption('4')
  await page.getByRole('textbox', { name: 'قيمة المسافة' }).fill('2rem')
  await page.getByRole('button', { name: 'تعديل' }).first().click()

  await enterPreview(page)
  await previewReady(page)
  // the canvas document rebuild is debounced, so the rendered page lags the
  // store by up to ~800ms: wait for the rendered result, not a timeout
  await expectPaddings(page, ['32px', '3px'])
  const paddings = await buttonPaddings(page)
  expect(paddings).toContain('32px') // the tagged node followed the step
  expect(paddings).toContain('3px') // the untagged node kept its value
})

test('a step edit propagates across pages', async ({ page }) => {
  await seedTwoButtons(page)

  // page 1: b1 tagged on-scale
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  await page.getByRole('textbox', { name: 'الحشو' }).fill('1rem')

  // page 2: b2 tagged on-scale, b3 off-scale
  await switchPage(page, 'Home 2')
  await selectNode(page, 'b2')
  await page.getByRole('textbox', { name: 'الحشو' }).fill('1rem')
  await expect.poll(async () => (await nodeStyleOf(page, 'b2'))?.padding).toBe('1rem')
  await selectNode(page, 'b3')
  await page.getByRole('textbox', { name: 'الحشو' }).fill('3px')

  // edit the step: the tagged node on THIS page follows in the render…
  await page.getByRole('button', { name: 'الرموز التصميمية' }).click()
  await page.getByRole('combobox', { name: 'خطوة المسافة' }).selectOption('4')
  await page.getByRole('textbox', { name: 'قيمة المسافة' }).fill('2rem')
  await page.getByRole('button', { name: 'تعديل' }).first().click()

  await enterPreview(page)
  await previewReady(page)
  await expectPaddings(page, ['32px', '3px'])

  // …and the tagged node on the OTHER page followed in the project: a
  // single-page seed cannot see the cross-page propagation defect
  await expect.poll(async () => (await nodeStyleOf(page, 'b1'))?.padding).toBe('2rem')
})

test('the inspector chips follow the design scale', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  await page.getByRole('textbox', { name: 'الحشو' }).first().fill('16px')

  // the chips are the scale's steps in the field's own unit, around the value
  // (scoped to the padding row: the margin row and other groups carry chips
  // with the same label)
  const paddingRow = page.locator('[data-row="padding"]')
  await expect(paddingRow.getByRole('button', { name: '16px', exact: true })).toBeVisible()
  await expect(paddingRow.getByRole('button', { name: '4px', exact: true })).toBeVisible()

  // edit the step: the node follows, and the chips follow with it — the
  // propagated value is the step's own value (2rem), so the chips now speak rem
  await page.getByRole('button', { name: 'الرموز التصميمية' }).click()
  await page.getByRole('combobox', { name: 'خطوة المسافة' }).selectOption('4')
  await page.getByRole('textbox', { name: 'قيمة المسافة' }).fill('2rem')
  await page.getByRole('button', { name: 'تعديل' }).first().click()
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()

  await expect(page.getByRole('textbox', { name: 'الحشو' }).first()).toHaveValue('2rem')
  await expect(paddingRow.getByRole('button', { name: '2rem', exact: true })).toBeVisible()
  // the window moved up with the value: a step only the higher window shows
  await expect(paddingRow.getByRole('button', { name: '2.5rem', exact: true })).toBeVisible()
  // …and the px-labelled chips of the old window are gone
  await expect(paddingRow.getByRole('button', { name: '16px', exact: true })).toHaveCount(0)
})

test('a value written on its step shows the token badge', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  const paddingRow = page.locator('[data-row="padding"]')
  await page.getByRole('textbox', { name: 'الحشو' }).first().fill('1rem')
  await expect(paddingRow.getByRole('button', { name: 'رمز: space-4' })).toBeVisible()
})

test('typing an off-step value snaps to the step', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b4')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  await page.getByRole('textbox', { name: 'الحشو' }).first().fill('16.5px')
  await expect.poll(async () => (await nodeStyleOf(page, 'b4'))?.padding).toBe('16px')
  const paddingRow = page.locator('[data-row="padding"]')
  await expect(paddingRow.getByRole('button', { name: 'رمز: space-4' })).toBeVisible()
})

test('the badge writes the step own value into the field', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  // 16px is the same value as the space-4 step (1rem) in the other unit
  await page.getByRole('textbox', { name: 'الحشو' }).first().fill('16px')
  const paddingRow = page.locator('[data-row="padding"]')
  const badge = paddingRow.getByRole('button', { name: 'رمز: space-4' })
  await expect(badge).toBeVisible()

  // the badge click writes the step's own value, not the typed one
  await badge.click()
  await expect(page.getByRole('textbox', { name: 'الحشو' }).first()).toHaveValue('1rem')
  await expect.poll(async () => (await nodeStyleOf(page, 'b1'))?.padding).toBe('1rem')
})

test('the canvas device widths follow the design screens', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b1')

  // the device switch is a cycle: desktop → tablet → phone
  await page.getByRole('button', { name: 'لوحي' }).click()
  await page.getByRole('button', { name: 'هاتف' }).click()
  // the default screen scale drives the phone canvas: 640px, not 390
  await expect(page.locator('iframe:visible')).toHaveAttribute('data-width', '640')

  // a custom step applies to the canvas while the device stays phone
  await page.getByRole('button', { name: 'الرموز التصميمية' }).click()
  await page.getByRole('combobox', { name: 'خطوة الشاشة' }).selectOption('sm')
  await page.getByRole('textbox', { name: 'قيمة الشاشة' }).fill('20rem')
  await page.getByRole('button', { name: 'تعديل' }).last().click()
  await expect(page.locator('iframe:visible')).toHaveAttribute('data-width', '320')
})

test('a font family chip writes the stack and raises the signal', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()

  // the typography group is collapsed by default: open it, then click the
  // chip named after the family (it writes the whole stack, not the name)
  await page.getByRole('button', { name: 'خطوط' }).click()
  const fontRow = page.locator('[data-row="fontFamily"]')
  await expect(fontRow.getByRole('button', { name: 'sans', exact: true })).toBeVisible()
  await fontRow.getByRole('button', { name: 'sans', exact: true }).click()

  await expect
    .poll(async () => (await nodeStyleOf(page, 'b1'))?.fontFamily)
    .toContain('"Noto Sans"')
  await expect(fontRow.getByRole('button', { name: 'رمز: font-sans' })).toBeVisible()
})

test('a token-less value keeps its output and shows no badge', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b4')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  const paddingRow = page.locator('[data-row="padding"]')
  await page.getByRole('textbox', { name: 'الحشو' }).first().fill('3px')

  // an off-scale value carries no token: no badge, no snap, no noise
  await expect(paddingRow.getByRole('button', { name: /^رمز: / })).toHaveCount(0)

  // the rendered page keeps the value exactly as written (the canvas document
  // rebuild is debounced, so the render lags the store: wait for it)
  await enterPreview(page)
  await expect(canvas(page).locator('[data-qid="b4"]')).toBeVisible({ timeout: 5000 })
  await expect
    .poll(async () => (await buttonPaddings(page))?.includes('3px'), { timeout: 5000 })
    .toBe(true)
})

test('the badge writes the current step value after the step is edited', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  const paddingRow = page.locator('[data-row="padding"]')
  await page.getByRole('textbox', { name: 'الحشو' }).first().fill('1rem')
  await expect(paddingRow.getByRole('button', { name: 'رمز: space-4' })).toBeVisible()

  // edit the step: the tagged node follows to the new value
  await page.getByRole('button', { name: 'الرموز التصميمية' }).click()
  await page.getByRole('combobox', { name: 'خطوة المسافة' }).selectOption('4')
  await page.getByRole('textbox', { name: 'قيمة المسافة' }).fill('2rem')
  await page.getByRole('button', { name: 'تعديل' }).first().click()
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  await expect.poll(async () => (await nodeStyleOf(page, 'b1'))?.padding).toBe('2rem')

  // the badge click resolves the token against the LIVE design: it writes the
  // step's new value, never the stale one the signal was attached with
  await paddingRow.getByRole('button', { name: 'رمز: space-4' }).click()
  await expect(page.getByRole('textbox', { name: 'الحشو' }).first()).toHaveValue('2rem')
  await expect.poll(async () => (await nodeStyleOf(page, 'b1'))?.padding).toBe('2rem')
})

test('a fontSize on its step shows the badge and the scale chips', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  // the typography group is collapsed by default
  await page.getByRole('button', { name: 'خطوط' }).click()
  const row = page.locator('[data-row="fontSize"]')
  await page.getByRole('textbox', { name: 'الحجم', exact: true }).fill('1rem')

  await expect(row.getByRole('button', { name: 'رمز: text-base' })).toBeVisible()
  await expect(row.getByRole('button', { name: '0.75rem', exact: true })).toBeVisible()
})

test('the color field chips its family with swatches, never raw values', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  // the colors group is collapsed by default
  await page.getByRole('button', { name: 'ألوان' }).click()

  const row = page.locator('[data-row="color"]')
  // an off-palette value lands on the nearest family, named with swatches
  // (exact names: 'blue-50' is a substring of 'blue-500')
  await page.getByRole('textbox', { name: 'لون النص' }).fill('#1d4ed8')

  await expect(row.getByRole('button', { name: 'blue-50', exact: true })).toBeVisible()
  await expect(row.getByRole('button', { name: 'blue-500', exact: true })).toBeVisible()
  // no raw value ever becomes a chip label
  await expect(row.getByRole('button', { name: /^oklch/ })).toHaveCount(0)
  // the swatch dot carries the color the chip writes
  const swatch = row
    .getByRole('button', { name: 'blue-50', exact: true })
    .locator('span[aria-hidden="true"]')
  await expect(swatch).toHaveCount(1)
})

test('a width written on a size step shows the badge and the scale chips', async ({ page }) => {
  await seedTwoButtons(page)
  await selectNode(page, 'b1')
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
  const row = page.locator('[data-row="width"]')
  // 24rem is the size scale's 96 step
  await page.getByRole('textbox', { name: 'العرض' }).fill('24rem')

  await expect(row.getByRole('button', { name: 'رمز: size-96' })).toBeVisible()
  await expect(row.getByRole('button', { name: '100%', exact: true })).toBeVisible()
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
  await page.getByText('رفع ملف', { exact: true }).click()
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
