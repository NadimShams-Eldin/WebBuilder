import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { AA_TEXT_MIN, NEUTRAL, contrastRatio, meetsAaText, relativeLuminance } from './contrast.ts'

/** The editor paints its chrome with Tailwind's neutral scale. The hex values
 *  below are what a browser renders for that scale (oklch → sRGB), measured
 *  in Chromium, so the numbers here are the ones the user really sees. */
describe('contrast', () => {
  it('measures the two ends of the scale', () => {
    assert.equal(Math.round(contrastRatio('#000000', '#ffffff') * 100) / 100, 21)
    assert.equal(Math.round(contrastRatio('#ffffff', '#ffffff') * 100) / 100, 1)
  })

  it('is symmetric', () => {
    assert.equal(contrastRatio(NEUTRAL['600'], '#ffffff'), contrastRatio('#ffffff', NEUTRAL['600']))
  })

  it('knows the relative luminance of a color', () => {
    assert.equal(relativeLuminance('#ffffff'), 1)
    assert.equal(relativeLuminance('#000000'), 0)
  })

  it('shows why neutral-400 cannot carry text and neutral-600 can', () => {
    // neutral-400 on the editor surfaces: far below the 4.5:1 of WCAG 1.4.3
    assert.equal(meetsAaText(NEUTRAL['400'], '#ffffff'), false)
    assert.equal(meetsAaText(NEUTRAL['400'], NEUTRAL['100']), false)
    // neutral-500 clears the bar on white but not on a tinted panel
    assert.equal(meetsAaText(NEUTRAL['500'], '#ffffff'), true)
    assert.equal(meetsAaText(NEUTRAL['500'], NEUTRAL['100']), false)
    // neutral-600 clears it everywhere in light mode
    assert.equal(meetsAaText(NEUTRAL['600'], '#ffffff'), true)
    assert.equal(meetsAaText(NEUTRAL['600'], NEUTRAL['50']), true)
    assert.equal(meetsAaText(NEUTRAL['600'], NEUTRAL['100']), true)
  })

  it('keeps the dark mode text on the dark surfaces', () => {
    assert.equal(meetsAaText(NEUTRAL['400'], NEUTRAL['900']), true)
    assert.equal(meetsAaText(NEUTRAL['400'], NEUTRAL['800']), true)
  })

  it('holds the 4.5:1 floor of WCAG 1.4.3', () => {
    assert.equal(AA_TEXT_MIN, 4.5)
  })
})
