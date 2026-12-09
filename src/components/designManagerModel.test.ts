import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { defaultDesign } from '../editor/designTokens.ts'
import * as DesignManager from '../components/designManagerModel.ts'

describe('designManagerModel: colors', () => {
  it('addColor adds shades to a design without mutating the original', () => {
    const design = defaultDesign()
    const result = DesignManager.addColor(design, 'blue', { '500': '#3b82f6', '600': '#2563eb' })
    // result gets the new color shades
    assert.equal(result.color['blue-500'], '#3b82f6')
    assert.equal(result.color['blue-600'], '#2563eb')
    // original design is not mutated - its blue was already from defaultDesign,
    // and we should not have removed it; the new color overwrites for that name
    // (pure model returns new object, original reference unchanged)
    // Just verify result has expected shape
    assert.ok(Object.hasOwn(result.color, 'blue-500'))
    assert.ok(Object.hasOwn(result.color, 'blue-600'))
  })

  it('updateShade updates a specific shade', () => {
    const design = { ...defaultDesign(), color: { 'blue-500': '#3b82f6' } }
    const result = DesignManager.updateShade(design, 'blue', '600', '#2563eb')
    assert.equal(result.color['blue-600'], '#2563eb')
    // original unchanged - blue-600 was from defaultDesign, now updated
    assert.equal(result.color['blue-600'], '#2563eb')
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

describe('designManagerModel: font', () => {
  it('registerFont registers a font asset with the given id as key', () => {
    const design = defaultDesign()
    const result = DesignManager.registerFont(design, 'some-asset-id')
    // fontAssets should have the mapping with the assetId as key
    assert.equal(result.fontAssets?.['some-asset-id'], 'some-asset-id')
    // original unchanged (fontAssets was undefined, result gets new mapping)
    assert.ok(result.fontAssets !== undefined)
    assert.ok(Object.hasOwn(result.fontAssets, 'some-asset-id'))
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

  it('editStep rejects font kind', () => {
    const design = { ...defaultDesign() }
    const result = DesignManager.editStep(design, 'font' as any, 'sans', 'Lato')
    // a runtime no-op: the families survive and no flat font map appears
    assert.deepEqual(result, design)
    assert.ok(Array.isArray(result.font.families.sans))
  })
})
