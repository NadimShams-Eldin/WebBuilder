// Measures the built app's Largest Contentful Paint and Total Blocking Time in
// a real browser, and prints them as a markdown table row for the roadmap.
//
// Usage:
//   npm run build
//   node scripts/measure-perf.mjs [url]
//
// Without a url it serves dist/ on a local port with a one-file static server,
// measures, and closes. The numbers are an approximation by design: TBT is the
// sum of the long tasks' overrun past 50ms before the page went quiet, which is
// the field definition's first-order term.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { join, extname, normalize } from 'node:path'
import { chromium } from 'playwright'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
}

async function serve(dist, port) {
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? '/', 'http://localhost')
      const target = join(dist, normalize(decodeURIComponent(url.pathname)))
      const body = await readFile(target)
      response.writeHead(200, {
        'content-type': MIME[extname(target)] ?? 'application/octet-stream',
      })
      response.end(body)
    } catch {
      response.writeHead(404).end('not found')
    }
  })
  await new Promise((resolve) => server.listen(port, resolve))
  return server
}

const provided = process.argv[2]
const port = 4399
let server = null
let url = provided
if (!url) {
  server = await serve(new URL('../dist', import.meta.url).pathname, port)
  url = `http://localhost:${port}/`
}

const browser = await chromium.launch()
const page = await browser.newPage()
await page.goto(url, { waitUntil: 'load' })

// collect the paint and long-task entries from inside the page
const measures = await page.evaluate(
  () =>
    new Promise((resolve) => {
      const paints = []
      const longTasks = []
      let quietAt = 0
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'largest-contentful-paint') paints.push(entry.startTime)
          if (entry.entryType === 'longtask') {
            longTasks.push({ start: entry.startTime, duration: entry.duration })
            quietAt = Math.max(quietAt, entry.startTime + entry.duration)
          }
        }
      })
      observer.observe({ type: 'largest-contentful-paint', buffered: true })
      observer.observe({ type: 'longtask', buffered: true })
      // let the page settle: the app boots, then the canvas handshake runs
      window.setTimeout(() => {
        const load = performance.getEntriesByType('navigation')[0]
        resolve({
          lcp: paints.length ? paints[paints.length - 1] : null,
          longTasks,
          quietAt,
          load: load ? load.loadEventEnd : null,
          window: 5000,
        })
      }, 5000)
    }),
)

const lcp = measures.lcp === null ? 'n/a' : `${Math.round(measures.lcp)} ms`
// the blocking budget: every long task observed before the page went quiet,
// and when the page never blocked, zero — the observation window is 5s
const budget = measures.quietAt > 0 ? measures.quietAt : measures.window
const tbt = measures.longTasks
  .filter((task) => task.start < budget)
  .reduce((sum, task) => sum + Math.max(0, task.duration - 50), 0)
const tasks = measures.longTasks.length

await browser.close()
if (server) await new Promise((resolve) => server.close(resolve))

console.log('| metric | value |')
console.log('| --- | --- |')
console.log(`| Largest Contentful Paint | ${lcp} |`)
console.log(`| Total Blocking Time (≈) | ${Math.round(tbt)} ms |`)
console.log(`| Long tasks | ${tasks} |`)
console.log('')
console.log(`measured ${url} over a 5s observation window`)
