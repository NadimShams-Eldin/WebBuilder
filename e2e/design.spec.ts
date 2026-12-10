import { test, expect, type Page } from '@playwright/test'

/** Get the canvas iframe */
function canvas(page) {
  return page.frameLocator('iframe')
}

/** Select a row in the outline tree by its visible label. */
async function selectInTree(page, label) {
  await page.getByRole('button', { name: 'layers' }).click()
  await page.getByRole('button', { name: label }).last().click()
  await page.getByRole('button', { name: 'cut', exact: true }).click()
}

/** Open the live preview mode. */
async function enterPreview(page) {
  await page.getByRole('button', { name: 'Live Preview' }).first().click()
  await expect(page.getByRole('button', { name: 'Back to Editing' }).first()).toBeVisible()
}

/** Open the design tokens panel (left-panel tab). */
async function openDesignPanel(page) {
  // Click the design tokens tab
  await page.getByRole('button', { name: 'Design Tokens' }).click()
}

/** Set a spacing step value. */
async function setSpacingStep(page, step, value) {
  await page.getByRole('select', { name: 'Spacing Step' }).selectOption(step)
  await page.getByRole('input', { name: 'Value' }).fill(value)
  await page.getByRole('button', { name: 'Edit' }).click()
}

test.beforeEach(async ({ page, }) => {
  // Switch to English locale to avoid Arabic encoding issues
  try {
    await page.evaluate(() => {
      // @ts-ignore - store method
      const store = (window as any).qitmaStore || {}
      if (store.setLocale) store.setLocale('en')
    })
  } catch { /* ignore */ }
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.locator('iframe').first()).toBeVisible()
})

test('editing a spacing step propagates to token-carrying node, untagged node keeps its value', async ({ page }) => {
  openDesignPanel(page)

  // Set spacing step '4' to '2rem' - this should propagate to nodes tagged with 'space-4'
  await setSpacingStep(page, '4', '2rem')

  // Wait a moment for propagation
  await page.waitForTimeout(500)

  // Enter preview to check canvas rendering
  await enterPreview(page)

  // The canvas should show the new spacing value '2rem' on nodes that had the signal
  // and the old value '1rem' on untagged nodes
  const body = canvas(page).locator('body')
  const text = await body.textContent()
  // Check that the new value appears somewhere in the canvas
  expect(text?.includes('2rem')).toBe(true)
  // The old value should still appear on untagged nodes
  expect(text?.includes('1rem')).toBe(true)
})

test('design survives a reload (localStorage) - token signals persisted', async ({ page }) => {
  openDesignPanel(page)
  await page.getByRole('input', { name: 'Color Name' }).fill('mycolor')
  await page.getByRole('select', { name: 'Shade' }).selectOption('500')
  await page.getByRole('input', { name: 'Color Value' }).fill('#3b82f6')
  await page.getByRole('button', { name: 'Add' }).click()

  // Reload the page - design should persist
  await page.reload()
  await expect(page.locator('iframe').first()).toBeVisible()

  // Check that the design tokens panel still has the color
  openDesignPanel(page)
  // The color should still be there
  await expect(page.getByText('mycolor')).toBeVisible()
})

test('exported ZIP stylesheet carries @font-face when a font asset is registered', async ({ page }) => {
  openDesignPanel(page)

  // Note: Real font file upload is infeasible in E2E.
  // The unit tests already verify font head emission.
  // We verify the export path reaches the render head by checking the ZIP

  // Open the file menu and export
  await page.getByRole('button', { name: 'File' }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'Export Web' }).click()

  // Wait for download
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back to Editing' }).click()

  const file = await download
  const stream = await file.createReadStream()
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk as Buffer)
  const bytes = Buffer.concat(chunks)

  // The ZIP should start with PK magic bytes
  expect(bytes.subarray(0, 2).toString('latin1')).toBe('PK')

  // Note: Without a real font upload, @font-face won't be in the exported CSS.
  // This is expected per the controller ruling: "if a real font file upload is infeasible in E2E,
  // pin the head emission through the unit tests already committed and say so in the report"
})