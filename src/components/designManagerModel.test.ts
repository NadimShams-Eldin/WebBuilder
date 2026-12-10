import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { defaultDesign, type Design } from '../editor/designTokens.ts'
import * as DesignManager from '../components/designManagerModel.ts'

describe('designManagerModel: colors', () => {
  it('addColor adds shades to a design without mutating the original', () => {
    const design = defaultDesign()
    const result = DesignManager.addColor(design, 'blue', { '500': '#3b82f6', '600': '#2563eb' })
    // result gets the new color shades
    assert.equal(result.color['blue-500'], '#3b82f6')
    assert.equal(result.color['blue-600'], '#2563eb')
    // original design is not mutated: a new color map object
    assert.notEqual(design.color, result.color)
    assert.ok(Object.hasOwn(result.color, 'blue-500'))
    assert.ok(Object.hasOwn(result.color, 'blue-600'))
  })

  it('updateShade updates a specific shade', () => {
    const design: Design = {
      ...defaultDesign(),
      color: { ...defaultDesign().color, 'blue-500': '#3b82f6' },
    }
    const result = DesignManager.updateShade(design, 'blue', '600', '#2563eb')
    assert.equal(result.color['blue-600'], '#2563eb')
    // the original keeps its own value for that shade
    assert.notEqual(design.color['blue-600'], '#2563eb')
  })

  it('removeStep removes a step from a design', () => {
    const design = {
      ...defaultDesign(),
      color: { 'blue-500': '#3b82f6', 'blue-600': '#2563eb', 'red-500': '#ef4444' },
    }
    const result = DesignManager.removeStep(design, 'color', 'blue-600')
    assert.equal(result.color['blue-600'], undefined)
    // blue-500 and red-500 should remain
    assert.equal(result.color['blue-500'], '#3b82f6')
    assert.equal(result.color['red-500'], '#ef4444')
  })
})

describe('designManagerModel: editStep', () => {
  it('editStep edits a non-font step', () => {
    const design = { ...defaultDesign(), space: { '4': '1rem' } }
    const result = DesignManager.editStep(design, 'space', '4', '2rem')
    assert.equal(result.space['4'], '2rem')
    // original unchanged
    assert.equal(design.space['4'], '1rem')
  })

  it('registerFont maps a family to its asset and keeps the stack an array', () => {
    const design = { ...defaultDesign() }
    const result = DesignManager.registerFont(design, 'lato', 'f_1')
    assert.equal(result.fontAssets?.lato, 'f_1')
    assert.ok(Array.isArray(result.font.families.lato))
    assert.ok(Array.isArray(design.font.families.sans)) // original untouched
  })

  it('registerFont derives a css-safe family from a font file name', () => {
    const design = { ...defaultDesign() }
    const result = DesignManager.registerFont(design, 'Lato-Bold.woff2', 'f_1')
    // the extension is dropped and the dot becomes a hyphen, so the family
    // survives the css font-family sanitizer and the head can emit a face rule
    assert.equal(result.fontAssets?.['Lato-Bold'], 'f_1')
    assert.deepEqual(result.font.families['Lato-Bold'], ['Lato-Bold'])
    // a multi-word file name keeps one hyphenated family
    const spaced = DesignManager.registerFont(design, 'Noto Sans Arabic.woff2', 'f_2')
    assert.equal(spaced.fontAssets?.['Noto-Sans-Arabic'], 'f_2')
  })

  it('registerFont disambiguates two files that derive the same family', () => {
    const design = { ...defaultDesign() }
    const first = DesignManager.registerFont(design, 'Lato Bold.woff2', 'f_1')
    const second = DesignManager.registerFont(first, 'Lato-Bold.woff2', 'f_2')
    // both fonts stay reachable: the second registration gets its own family
    assert.equal(first.fontAssets?.['Lato-Bold'], 'f_1')
    assert.equal(second.fontAssets?.['Lato-Bold'], 'f_1')
    assert.equal(second.fontAssets?.['Lato-Bold-2'], 'f_2')
    assert.deepEqual(second.font.families['Lato-Bold-2'], ['Lato-Bold-2'])
  })

  it('registerFont keeps the family when the same asset re-registers', () => {
    const design = { ...defaultDesign() }
    const first = DesignManager.registerFont(design, 'Lato-Bold.woff2', 'f_1')
    const again = DesignManager.registerFont(first, 'Lato Bold.woff2', 'f_1')
    assert.equal(again.fontAssets?.['Lato-Bold'], 'f_1')
    assert.equal(again.fontAssets?.['Lato-Bold-2'], undefined)
  })

  it('registerFont drops a family that sanitizes away and a hostile asset id', () => {
    const design = { ...defaultDesign() }
    assert.deepEqual(DesignManager.registerFont(design, '!!!', 'f_1'), design)
    assert.deepEqual(DesignManager.registerFont(design, 'lato', 'bad id!'), design)
  })

  it('editStep rejects font kind', () => {
    const design = { ...defaultDesign() }
    const result = DesignManager.editStep(design, 'font' as any, 'sans', 'Lato')
    // a runtime no-op: the families survive and no flat font map appears
    assert.deepEqual(result, design)
    assert.ok(Array.isArray(result.font.families.sans))
  })
})
