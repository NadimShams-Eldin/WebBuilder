import { test, expect, type Page } from '@playwright/test'

/** Characterization for the StyleInspector split: the inspector's own
 *  interactions (search, quick values, the unit select) had no direct
 *  coverage — everything else edits styles through other surfaces. Confirmed
 *  green on the unchanged component before anything moved. */

async function seedContainer(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => {
    const project = {
      id: 'prj-style',
      name: 'أنماط',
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
  })
  await page.reload()
  await page.frameLocator('iframe:visible').locator('[data-qid="r"]').first().click()
  await page.getByRole('button', { name: 'الأنماط', exact: true }).click()
}

const rootStyle = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem('qitma-project')
    if (!raw) return null
    const walk = (node: {
      style?: Record<string, string>
      children?: unknown[]
    }): Record<string, string> | null => {
      if (node.style && Object.keys(node.style).length) return node.style
      for (const child of node.children ?? []) {
        const found = walk(child as never)
        if (found) return found
      }
      return null
    }
    return walk(JSON.parse(raw).project.pages[0].root)
  })

test('the inspector filters fields by their label', async ({ page }) => {
  await seedContainer(page)
  const search = page.getByPlaceholder('بحث في الخصائص')
  await expect(search).toBeVisible()

  await search.fill('لون')
  // only the colors group survives a label search
  await expect(page.getByText('ألوان', { exact: true })).toBeVisible()
  await expect(page.getByText('لا نتائج مطابقة')).toHaveCount(0)

  await search.fill('صفة غير موجودة')
  await expect(page.getByText('لا نتائج مطابقة')).toBeVisible()
})

test('a quick value and the unit select write the node style', async ({ page }) => {
  await seedContainer(page)
  // the layout group is open by default; its first quick value belongs to gap
  await page.getByRole('button', { name: '12px', exact: true }).first().click()
  await expect.poll(async () => (await rootStyle(page))?.gap).toBe('12px')

  // the first unit select belongs to the same gap field
  await page.getByLabel('الوحدة').first().selectOption('%')
  await expect.poll(async () => (await rootStyle(page))?.gap).toBe('12%')
})

test('the used-only toggle narrows the field list', async ({ page }) => {
  await seedContainer(page)
  // the seeded root uses flex and gap, so the layout group stays while the
  // colors group — nothing used in it — drops out entirely
  await expect(page.getByText('ألوان', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'المستخدمة فقط' }).click()
  await expect(page.getByText('ألوان', { exact: true })).toHaveCount(0)
  await expect(page.getByText('تخطيط', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'عرض الكل' }).click()
  await expect(page.getByText('ألوان', { exact: true })).toBeVisible()
})
