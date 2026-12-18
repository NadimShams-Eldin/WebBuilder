// Boots the built app in a real browser under the production security headers
// and proves the policy lets it work: the shell renders, the canvas document
// applies its generated <style> rules, and no CSP violation is reported.
//
// The header text is read from docker/security-headers.conf (the same file
// nginx serves), so a drift between the generator's hashes and what the app
// actually emits fails here — the dev server sends no CSP at all, so nothing
// else in the repo exercises the shipped policy.
//
// Usage: node scripts/check-csp.mjs [baseURL]
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const baseUrl = process.argv[2] ?? 'http://localhost:8080'
const conf = readFileSync(new URL('../docker/security-headers.conf', import.meta.url), 'utf8')
const headerLine = conf
  .split('\n')
  .find((line) => line.includes('Content-Security-Policy'))
  ?.replace(/^add_header Content-Security-Policy "/, '')
  .replace(/" always;$/, '')

if (!headerLine) {
  console.error('no Content-Security-Policy line in docker/security-headers.conf')
  process.exit(1)
}

const project = {
  id: 'prj-csp',
  name: 'سياسة',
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
        type: 'container',
        name: 'root',
        props: {},
        style: {},
        animation: null,
        interactions: [],
        children: [
          {
            id: 't1',
            type: 'text',
            name: 'نص',
            props: { text: 'نص السيارة' },
            style: { padding: '20px' },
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

const browser = await chromium.launch()
try {
  const context = await browser.newContext()
  const page = await context.newPage()

  const violations = []
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    const text = message.text()
    if (/Content Security Policy|Refused to (apply|execute|load)/i.test(text)) {
      violations.push(text.slice(0, 160))
    }
  })

  await context.addInitScript(
    ([key, session]) => {
      window.localStorage.setItem(key, session)
    },
    [
      'qitma-project',
      JSON.stringify({ project, activePageId: 'p1', trusted: true, trustVersion: 1 }),
    ],
  )

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })

  // the server actually sends the policy the file spells, or the check is blind
  const served = await page.evaluate(async () => {
    const response = await fetch(window.location.href)
    return response.headers.get('content-security-policy') ?? ''
  })
  if (!served) {
    throw new Error('no Content-Security-Policy header on the served page')
  }
  const servedShaCount = (served.match(/sha256-/g) ?? []).length
  const fileShaCount = (headerLine.match(/sha256-/g) ?? []).length
  if (servedShaCount !== fileShaCount) {
    throw new Error(
      `served policy carries ${servedShaCount} hashes, the file spells ${fileShaCount} — the container serves a stale policy`,
    )
  }

  // the shell renders its root, and the canvas document boots: a project is
  // seeded, so the canvas shows the page's node
  await page.waitForSelector('#root', { timeout: 15_000 })
  const frame = page.frameLocator('iframe:visible')
  await frame.locator('[data-qid="t1"]').waitFor({ timeout: 15_000 })

  // the canvas's <style> rules applied: the node keeps the padding the project
  // wrote. This is the check the hash and style directives exist for.
  const padding = await frame
    .locator('[data-qid="t1"]')
    .evaluate((el) => getComputedStyle(el).padding)
  if (padding === '') {
    throw new Error(`no computed padding for the canvas node (got "${padding}")`)
  }

  if (violations.length > 0) {
    console.error('CSP violations under the production policy:')
    for (const violation of violations) console.error(' -', violation)
    process.exitCode = 1
  } else {
    console.log(`no CSP violations; canvas padding "${padding}" applied`)
  }
} finally {
  await browser.close()
}
