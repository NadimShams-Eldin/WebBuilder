import { test, expect, type Page } from '@playwright/test'

/** The editor chrome used neutral-400 for muted text in light mode (2.58:1 on
 *  white) and neutral-300 for the separators (1.48:1) — both far below the
 *  4.5:1 that WCAG 1.4.3 asks of body text. This test walks the rendered
 *  chrome, resolves the real background behind every text and reports what
 *  still misses the bar, in both themes. */

type Failure = {
  text: string
  ratio: number
  min: number
  color: string
  background: string
  className: string
}

/** The scan itself: colors are converted through a canvas because Chromium
 *  keeps the oklch space in the computed styles. */
async function scanContrast(page: Page): Promise<Failure[]> {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const cache = new Map<string, { r: number; g: number; b: number; a: number }>()
    const toRgba = (value: string) => {
      const cached = cache.get(value)
      if (cached) return cached
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = value
      ctx.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
      const alpha = a / 255
      const un = (channel: number) => (alpha === 0 ? 0 : channel / alpha)
      const color = { r: un(r), g: un(g), b: un(b), a: alpha }
      cache.set(value, color)
      return color
    }
    const over = (
      fg: { r: number; g: number; b: number; a: number },
      bg: { r: number; g: number; b: number; a: number },
    ) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
      a: 1,
    })
    const luminance = (c: { r: number; g: number; b: number }) => {
      const f = (v: number) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b)
    }
    const ratio = (
      a: { r: number; g: number; b: number },
      b: { r: number; g: number; b: number },
    ) => {
      const la = luminance(a)
      const lb = luminance(b)
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
    }
    const backgroundOf = (element: Element) => {
      let node: Element | null = element
      let acc: { r: number; g: number; b: number; a: number } | null = null
      while (node && node !== document.documentElement) {
        const bg = toRgba(getComputedStyle(node).backgroundColor)
        if (bg.a > 0) {
          acc = acc ? over(acc, bg) : bg
          if (acc.a >= 1) return acc
        }
        node = node.parentElement
      }
      const page = toRgba(getComputedStyle(document.body).backgroundColor)
      const fallback = page.a > 0 ? page : { r: 255, g: 255, b: 255, a: 1 }
      return acc ? over(acc, fallback) : fallback
    }
    const failures: Failure[] = []
    for (const element of document.querySelectorAll('body *')) {
      const style = getComputedStyle(element)
      if (style.display === 'none' || style.visibility === 'hidden') continue
      if (element.closest('[aria-hidden="true"]')) continue
      if (element.getClientRects().length === 0) continue
      // a disabled control is exempt from 1.4.3
      if (
        element.hasAttribute('disabled') ||
        element.getAttribute('aria-disabled') === 'true' ||
        element.closest('[disabled], fieldset[disabled]')
      ) {
        continue
      }
      const ownText = [...element.childNodes]
        .filter((node) => node.nodeType === 3)
        .map((node) => node.textContent?.trim() ?? '')
        .join(' ')
        .trim()
      if (!ownText) continue
      const background = backgroundOf(element)
      const color = over(toRgba(style.color), background)
      const size = parseFloat(style.fontSize)
      const weight = Number(style.fontWeight) || 400
      const large = size >= 24 || (size >= 18.66 && weight >= 700)
      const min = large ? 3 : 4.5
      const value = ratio(color, background)
      if (value < min) {
        failures.push({
          text: ownText.slice(0, 36),
          ratio: Math.round(value * 100) / 100,
          min,
          color: style.color,
          background: `rgb(${Math.round(background.r)}, ${Math.round(background.g)}, ${Math.round(background.b)})`,
          className: String(element.className).slice(0, 80),
        })
      }
    }
    return failures
  })
}

function report(failures: Failure[]) {
  return failures
    .map(
      (item) =>
        `${item.ratio} (min ${item.min}) "${item.text}" color=${item.color} bg=${item.background} cls=${item.className}`,
    )
    .join('\n')
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('button', { name: 'ملف', exact: true })).toBeVisible()
})

test('the light mode chrome keeps its text readable', async ({ page }) => {
  const failures = await scanContrast(page)
  expect(report(failures)).toBe('')
})

test('the dark mode chrome keeps its text readable', async ({ page }) => {
  await page.getByRole('button', { name: 'ليلي' }).click()
  await page.waitForTimeout(300)
  const failures = await scanContrast(page)
  expect(report(failures)).toBe('')
})

test('the timeline panel keeps its text readable', async ({ page }) => {
  await page.getByRole('button', { name: 'الخط الزمني', exact: true }).click()
  await page.waitForTimeout(300)
  const failures = await scanContrast(page)
  expect(report(failures)).toBe('')
})

test('the dialogs keep their text readable', async ({ page }) => {
  await page.getByRole('button', { name: 'ملف', exact: true }).click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'نشر الموقع' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  const publish = await scanContrast(page)
  await page.keyboard.press('Escape')

  await page.keyboard.press('Shift+Slash')
  await expect(page.getByRole('dialog')).toBeVisible()
  const shortcuts = await scanContrast(page)
  await page.keyboard.press('Escape')

  expect(report([...publish, ...shortcuts])).toBe('')
})
