import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { createNode } from './createNode.ts'
import { createDemoProject } from './demoProject.ts'
import { createProject } from './createProject.ts'
import { renderPageHtml, renderPageHtmlVariants } from './render.ts'

function projectWithAllRuntimeFeatures() {
  const project = createProject('اختبار')
  const page = project.pages[0]
  const animated = createNode('heading', 'feature_scroll')
  animated.props = { text: 'يظهر عند التمرير', level: 2 }
  animated.animation = {
    trigger: 'scroll',
    effect: 'fade',
    delay: 0,
    duration: 0.5,
    easing: 'ease-out',
  }

  const interactive = createNode('button', 'feature_interaction')
  interactive.props = { text: 'إعادة تشغيل', type: 'button' }
  interactive.interactions = [
    { id: 'interaction_1', event: 'click', action: 'restart', targetId: animated.id },
  ]

  const modal = createNode('modal', 'feature_modal')
  modal.children = [
    createNode('button', 'feature_modal_trigger'),
    createNode('text', 'feature_modal_body'),
  ]

  const carousel = createNode('carousel', 'feature_carousel')
  carousel.children = [
    createNode('heading', 'feature_slide_1'),
    createNode('text', 'feature_slide_2'),
  ]

  const features = createNode('container', 'feature_container')
  features.children = [animated, interactive, modal, carousel]
  page.root.children = [features, createNode('text', 'feature_trailing')]
  return { project, page }
}

function scriptBlocks(html: string): string[] {
  return html.match(/<script[\s\S]*?<\/script>/g) ?? []
}

describe('renderPageHtmlVariants', () => {
  test('should render editor and preview documents that match the existing renderer byte-for-byte', () => {
    const project = createDemoProject()
    const page = project.pages[0]

    const variants = renderPageHtmlVariants(project, page.root, page)

    assert.equal(variants.editor, renderPageHtml(project, page.root, 'editor', page))
    assert.equal(variants.preview, renderPageHtml(project, page.root, 'preview', page))
    assert.notEqual(variants.editor, variants.preview)
    assert.ok(variants.editor.includes('function measureReply'))
    assert.ok(variants.preview.includes("type: 'navigate'"))
    assert.equal(variants.preview.includes('function measureReply'), false)
  })

  test('should keep animation and interaction runtime in both editor and preview documents', () => {
    const { project, page } = projectWithAllRuntimeFeatures()

    const variants = renderPageHtmlVariants(project, page.root, page)
    const editorScripts = scriptBlocks(variants.editor).join('\n')
    const previewScripts = scriptBlocks(variants.preview).join('\n')

    assert.match(editorScripts, /data-qanim="scroll"/)
    assert.match(editorScripts, /\[data-qix\]/)
    assert.match(previewScripts, /data-qanim="scroll"/)
    assert.match(previewScripts, /\[data-qix\]/)
  })

  test('should keep modal and carousel runtime only in the preview document', () => {
    const { project, page } = projectWithAllRuntimeFeatures()

    const variants = renderPageHtmlVariants(project, page.root, page)
    const editorScripts = scriptBlocks(variants.editor).join('\n')
    const previewScripts = scriptBlocks(variants.preview).join('\n')

    assert.doesNotMatch(editorScripts, /data-qmodal-open/)
    assert.doesNotMatch(editorScripts, /data-qcarousel-prev/)
    assert.match(previewScripts, /data-qmodal-open/)
    assert.match(previewScripts, /data-qcarousel-prev/)
  })
})
