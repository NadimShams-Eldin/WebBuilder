import { test, expect, type Page } from '@playwright/test'

/**
 * Typing must not rebuild the canvas document per character. Rebuilding writes
 * the iframe srcdoc, which reloads the whole document: measured at 32ms for a
 * one-node page and 47ms for an eighty-node page per keystroke before this
 * guard existed, while the editor-side commit cost is 0.02ms.
 */

const KEY_PAUSE = 150

async function seedProject(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  const children = []
  for (let i = 0; i < 20; i += 1) {
    children.push({
      id: `g${i}`,
      type: 'grid',
      name: `group-${i}`,
      props: {},
      style: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '12px' },
      animation: null,
      interactions: [],
      children: [0, 1, 2].map((j) => ({
        id: `p${i}_${j}`,
        type: 'text',
        name: 'text',
        props: { text: `فقرة ${i}-${j} نص طويل بعض الشيء لقياس كلفة الرسم` },
        style: {},
        animation: null,
        interactions: [],
        children: [],
      })),
    })
  }
  await page.evaluate((kids) => {
    const project = {
      id: 'prj-typing',
      name: 'كتابة',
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
            name: 'root',
            props: {},
            style: { display: 'flex', flexDirection: 'column', gap: '16px' },
            animation: null,
            interactions: [],
            children: kids,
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
  }, children)
  await page.reload()
  await page.frameLocator('iframe:visible').locator('[data-qid="p0_0"]').first().click()
  await expect(page.locator('textarea').first()).toBeVisible()
}

test('typing three characters rebuilds the canvas document at most twice', async ({ page }) => {
  await seedProject(page)

  // Count every srcdoc write or new iframe element while typing.
  await page.evaluate(() => {
    window.__canvasRebuilds = 0
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === 'attributes' && record.target.nodeName === 'IFRAME') {
          window.__canvasRebuilds += 1
        }
        if (record.type === 'childList') {
          record.addedNodes.forEach((node) => {
            if (node.nodeName === 'IFRAME') window.__canvasRebuilds += 1
          })
        }
      }
    })
    observer.observe(document.body, { attributes: true, childList: true, subtree: true })
    window.__canvasObserver = observer
  })

  const field = page.locator('textarea').first()
  await field.focus()
  for (const key of ['a', 'b', 'c']) {
    await field.press(key)
    await page.waitForTimeout(KEY_PAUSE)
  }

  const rebuilds = await page.evaluate(() => window.__canvasRebuilds)
  // one leading-edge rebuild plus one trailing rebuild, never one per key
  expect(rebuilds).toBeLessThanOrEqual(2)

  // the document always catches up after the debounce window closes
  await page.waitForTimeout(900)
  const canvasText = await page
    .frameLocator('iframe:visible')
    .locator('[data-qid="p0_0"]')
    .textContent()
  expect(canvasText).toContain('abc')
  await page.evaluate(() => window.__canvasObserver?.disconnect())
})

test('a single edit still reaches the canvas immediately', async ({ page }) => {
  await seedProject(page)
  const field = page.locator('textarea').first()
  await field.focus()
  await field.press('z')

  // leading edge: no debounce wait for a lone edit
  await expect(page.frameLocator('iframe:visible').locator('[data-qid="p0_0"]')).toContainText(
    'z',
    {
      timeout: 2000,
    },
  )
})
