import { gzipSync } from 'node:zlib'
import { test, expect, type Page } from '@playwright/test'

/** Mirrors src/editor/share.ts: gzip + base64url, so the app can decode it. */
function sharePayload(project: unknown): string {
  const bytes = gzipSync(Buffer.from(JSON.stringify(project), 'utf8'))
  return bytes.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function maliciousProject() {
  return {
    id: 'prj-e2e-xss',
    name: 'مشروع خبيث',
    theme: {
      fontFamily: 'system-ui</style><script>window.top.__xss = 1</script>',
      backgroundColor: 'red; } body { display: none }',
      textColor: '#171717',
      direction: 'rtl',
    },
    pages: [
      {
        id: 'p1',
        name: 'رئيسية',
        slug: 'index',
        root: {
          id: 'x" onmouseover="alert(1)',
          type: 'container',
          name: 'root',
          props: {},
          style: { display: 'block', padding: '1rem' },
          animation: null,
          interactions: [],
          children: [
            {
              id: 'a} body { display: none',
              type: 'link',
              name: 'link',
              props: { text: 'رابط خبيث', href: 'javascript:window.top.__linkXss=1' },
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
}

async function collectErrors(page: Page): Promise<string[]> {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

test('editor boots without console errors and renders the canvas', async ({ page }) => {
  const errors = await collectErrors(page)
  await page.goto('/')
  const canvas = page.frameLocator('iframe:visible')
  await expect(canvas.locator('body')).not.toBeEmpty()
  await expect(page.locator('iframe[data-kind="editor"]')).toHaveCount(1)
  await expect(canvas.locator('[data-qid]').first()).toBeVisible()
  expect(errors).toEqual([])
})

test('a malicious share link renders without executing anything', async ({ page }) => {
  const errors = await collectErrors(page)
  await page.goto(`/#q=${sharePayload(maliciousProject())}`)
  const frame = page.frameLocator('iframe:visible')
  await expect(frame.locator('[data-qid]').first()).toBeVisible()

  const handlers = await frame
    .locator('[onmouseover], [onerror], [onload], a[href^="javascript:"]')
    .count()
  expect(handlers).toBe(0)

  const breakoutClasses = await frame.locator('[class*="onmouseover"]').count()
  expect(breakoutClasses).toBe(0)

  const markers = await page.evaluate(() => ({
    xss: (window as unknown as { __xss?: number }).__xss ?? null,
    linkXss: (window as unknown as { __linkXss?: number }).__linkXss ?? null,
  }))
  expect(markers.xss).toBeNull()
  expect(markers.linkXss).toBeNull()
  expect(errors).toEqual([])
})

test('an invalid share link shows the missing-site state', async ({ page }) => {
  await page.goto('/#q=not-a-real-payload')
  await expect(page.getByText('الموقع غير موجود')).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
})

test('untrusted content opens in the editor with a strict sandbox', async ({ page }) => {
  await page.goto(`/#q=${sharePayload(maliciousProject())}`)
  await page.getByRole('button', { name: 'فتح في المحرّر' }).click()

  const canvas = page.locator('iframe:visible')
  await expect(canvas).toHaveAttribute('sandbox', 'allow-scripts')
  await expect(page.getByText('محتوى غير موثوق')).toBeVisible()

  await page.reload()
  await expect(page.locator('iframe:visible')).toHaveAttribute('sandbox', 'allow-scripts')
})

test('untrusted notice stays visible outside the live preview frame', async ({ page }) => {
  await page.goto(`/#q=${sharePayload(maliciousProject())}`)
  await page.getByRole('button', { name: 'فتح في المحرّر' }).click()
  await page.getByRole('button', { name: 'معاينة حية' }).first().click()

  const notice = page.getByText('محتوى غير موثوق', { exact: false })
  const previewFrame = page.locator('iframe[data-kind="preview"]')
  await expect(previewFrame).toBeVisible()
  await expect(notice).toBeInViewport()
  await expect(notice).toHaveAttribute('role', 'status')

  const frameBox = await previewFrame.boundingBox()
  const noticeBox = await notice.boundingBox()
  expect(frameBox).not.toBeNull()
  expect(noticeBox).not.toBeNull()
  if (!frameBox || !noticeBox) throw new Error('preview or notice has no layout box')
  expect(frameBox.y + frameBox.height).toBeLessThanOrEqual(noticeBox.y + 1)

  const expectedWidth = Number(await previewFrame.getAttribute('data-width'))
  const preview = page.frameLocator('iframe[data-kind="preview"]')
  await expect
    .poll(() =>
      preview.locator('html').evaluate((html) => html.ownerDocument.defaultView?.innerWidth ?? 0),
    )
    .toBe(expectedWidth)
})

test('the editor measures the canvas without same-origin', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()

  // The canvas runs with an opaque origin: no allow-same-origin anywhere.
  const canvas = page.locator('iframe:visible')
  await expect(canvas).toHaveAttribute('sandbox', 'allow-scripts')
  await expect(page.getByText('محتوى غير موثوق')).toHaveCount(0)

  // Evidence measurement still works through the message bridge.
  const frame = page.frameLocator('iframe:visible')
  const node = frame.locator('[data-qid]').nth(1)
  await node.click()
  const overlay = page.locator('[data-overlay="selection"]')
  await expect(overlay).toBeVisible()
  expect(await overlay.evaluate((el) => el.children.length)).toBeGreaterThan(0)
  await expect(page.locator('.bg-blue-50').first()).toBeVisible()
})
