import { test, expect, type Page } from '@playwright/test'

/** Characterization for the SelectionToolbar split: the floating toolbar's
 *  own actions (duplicate, wrap, copy/paste style, delete) had no direct
 *  coverage — everything else drove them through menus or shortcuts. Confirmed
 *  green on the unchanged component before anything moved. */

async function seedTree(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const project = {
      id: 'prj-toolbar',
      name: 'شريط',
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
            style: { display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px' },
            animation: null,
            interactions: [],
            children: [
              {
                id: 'h1',
                type: 'heading',
                name: 'عنوان',
                props: { text: 'عنوان', level: 1 },
                style: { color: '#b45309' },
                animation: null,
                interactions: [],
                children: [],
              },
              {
                id: 't1',
                type: 'text',
                name: 'نص',
                props: { text: 'نص' },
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
}

const toolbar = (page: Page) => page.locator('[data-guide="menu"]')
const canvas = (page: Page) => page.frameLocator('iframe:visible')

/** Walks the stored tree to the node with the given id. */
function nodeStyle(page: Page, id: string) {
  return page.evaluate((nodeId) => {
    const raw = localStorage.getItem('qitma-project')
    if (!raw) return null
    const walk = (node: { id: string; style?: Record<string, string>; children?: unknown[] }) => {
      if (node.id === nodeId) return node.style ?? null
      for (const child of node.children ?? []) {
        const found = walk(child as never)
        if (found) return found
      }
      return null
    }
    return walk(JSON.parse(raw).project.pages[0].root)
  }, id)
}

function childTypes(page: Page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem('qitma-project')
    if (!raw) return []
    const walk = (node: { id: string; type: string; children?: unknown[] }) => {
      if (node.children && node.children.length)
        return node.children.map((c) => (c as { type: string }).type)
      return []
    }
    return walk(JSON.parse(raw).project.pages[0].root)
  })
}

test('the toolbar duplicates the selected node', async ({ page }) => {
  await seedTree(page)
  await canvas(page).locator('[data-qid="t1"]').first().click()
  await expect(toolbar(page)).toBeVisible()

  await toolbar(page).locator('button[aria-label="تكرار"]').click()
  await expect.poll(() => childTypes(page)).toContain('text')
})

test('the toolbar deletes the selected node', async ({ page }) => {
  await seedTree(page)
  await canvas(page).locator('[data-qid="t1"]').first().click()
  await expect(toolbar(page)).toBeVisible()

  await toolbar(page).locator('button[aria-label="حذف"]').click()
  await expect.poll(async () => (await childTypes(page)).includes('text')).toBe(false)
  await expect(toolbar(page)).toHaveCount(0)
})

test('the wrap menu wraps the selection in the chosen container', async ({ page }) => {
  await seedTree(page)
  await canvas(page).locator('[data-qid="t1"]').first().click()
  await expect(toolbar(page)).toBeVisible()

  await toolbar(page).locator('button[aria-label="لف بحاوية"]').click()
  await expect(toolbar(page).locator('button', { hasText: 'لف بصندوق مرن' })).toBeVisible()
  await toolbar(page).locator('button', { hasText: 'لف بصندوق مرن' }).click()

  await expect.poll(async () => (await childTypes(page)).includes('flex')).toBe(true)
})

test('the style button copies a node style and pastes it onto another', async ({ page }) => {
  await seedTree(page)
  // copy from the heading, whose seeded style is a text color
  await canvas(page).locator('[data-qid="h1"]').first().click()
  await toolbar(page).locator('button[aria-label="نسخ النمط"]').click()

  await canvas(page).locator('[data-qid="t1"]').first().click()
  await expect(toolbar(page).locator('button[aria-label="لصق النمط"]')).toBeVisible()
  await toolbar(page).locator('button[aria-label="لصق النمط"]').click()

  await expect.poll(async () => (await nodeStyle(page, 't1'))?.color).toBe('#b45309')
})
