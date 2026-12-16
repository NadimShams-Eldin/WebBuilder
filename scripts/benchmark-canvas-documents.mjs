import { readFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { sanitizeProject } from '../src/editor/projectJson.ts'
import { renderPageHtml, renderPageHtmlVariants } from '../src/editor/render.ts'

const WARMUP_ITERATIONS = 1_000
const MEASURED_ITERATIONS = 3_000
const fixturePath = new URL('../public/demo/qitma-demo.json', import.meta.url)

function percentile(samples, value) {
  const sorted = [...samples].sort((left, right) => left - right)
  const index = Math.max(0, Math.ceil((value / 100) * sorted.length) - 1)
  return sorted[index]
}

function measure(scenario) {
  const samples = []
  let sink = 0
  for (let iteration = 0; iteration < MEASURED_ITERATIONS; iteration += 1) {
    const startedAt = performance.now()
    sink += scenario()
    samples.push(performance.now() - startedAt)
  }
  if (sink <= 0) throw new Error('benchmark produced no output')
  return {
    p50: percentile(samples, 50),
    p95: percentile(samples, 95),
  }
}

function warm(scenario) {
  let sink = 0
  for (let iteration = 0; iteration < WARMUP_ITERATIONS; iteration += 1) {
    sink += scenario()
  }
  if (sink <= 0) throw new Error('benchmark warmup produced no output')
}

const raw = JSON.parse(readFileSync(fixturePath, 'utf8'))
const project = sanitizeProject(raw)
if (!project) throw new Error('demo fixture failed sanitization')
const page = project.pages[0]
if (!page) throw new Error('demo fixture has no pages')

const renderDual = () => {
  const editor = renderPageHtml(project, page.root, 'editor', page)
  const preview = renderPageHtml(project, page.root, 'preview', page)
  return editor.length + preview.length
}

const renderShared = () => {
  const variants = renderPageHtmlVariants(project, page.root, page)
  return variants.editor.length + variants.preview.length
}

const dualEditor = renderPageHtml(project, page.root, 'editor', page)
const dualPreview = renderPageHtml(project, page.root, 'preview', page)
const shared = renderPageHtmlVariants(project, page.root, page)
if (shared.editor !== dualEditor || shared.preview !== dualPreview) {
  throw new Error('shared render variants changed the editor or preview output')
}

warm(renderDual)
warm(renderShared)
const dual = measure(renderDual)
const sharedResult = measure(renderShared)
const p50Improvement = ((dual.p50 - sharedResult.p50) / dual.p50) * 100
const p95Improvement = ((dual.p95 - sharedResult.p95) / dual.p95) * 100

console.log('Canvas document benchmark')
console.log('fixture: public/demo/qitma-demo.json')
console.log(`warmup: ${WARMUP_ITERATIONS} iterations per scenario`)
console.log(`measured: ${MEASURED_ITERATIONS} iterations per scenario`)
console.log(`dual: p50=${dual.p50.toFixed(4)}ms p95=${dual.p95.toFixed(4)}ms`)
console.log(`shared: p50=${sharedResult.p50.toFixed(4)}ms p95=${sharedResult.p95.toFixed(4)}ms`)
console.log(`improvement: p50=${p50Improvement.toFixed(1)}% p95=${p95Improvement.toFixed(1)}%`)
