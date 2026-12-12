import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { defaultDesign } from './designTokens.ts'
import type { StyleField } from './propertyFields.ts'
import * as Chips from './designChips.ts'

const design = defaultDesign()

const padding: StyleField = {
  prop: 'padding',
  labelKey: 'style.padding',
  kind: 'text',
  unit: true,
  tokenKind: 'space',
  quick: ['0', '4px', '8px', '16px', '24px', '32px'],
}

const maxWidth: StyleField = {
  prop: 'maxWidth',
  labelKey: 'style.maxWidth',
  kind: 'text',
  unit: true,
  quick: ['480px', '768px', '1200px'],
}

const borderRadius: StyleField = {
  prop: 'borderRadius',
  labelKey: 'style.borderRadius',
  kind: 'text',
  unit: true,
  tokenKind: 'radius',
  quick: ['0', '4px', '8px', '16px', '9999px'],
}

const fontWeight: StyleField = {
  prop: 'fontWeight',
  labelKey: 'style.fontWeight',
  kind: 'text',
  quick: ['400', '500', '600', '700'],
}

const fontFamily: StyleField = {
  prop: 'fontFamily',
  labelKey: 'style.fontFamily',
  kind: 'text',
  tokenKind: 'font',
  quick: [],
}

const color: StyleField = {
  prop: 'color',
  labelKey: 'style.color',
  kind: 'color',
  tokenKind: 'color',
}

describe('design chips', () => {
  it('renders the scale steps in the field unit around the current value', () => {
    const chips = Chips.chipsForField(padding, design, '16px')
    const labels = chips.map((chip) => chip.label)
    assert.ok(labels.includes('12px'), 'the step below the current value')
    assert.ok(labels.includes('16px'), 'the current step')
    assert.ok(labels.includes('20px'), 'the step above the current value')
    assert.ok(labels.includes('24px'), 'the second neighbour')
    // the semantic extra survives, and a value no scale carries does not appear
    assert.ok(labels.includes('0'), 'the zero extra')
    assert.ok(!labels.includes('100%'), 'no invented value')
    // writing a chip writes the same value the label shows
    const sixteen = chips.find((chip) => chip.label === '16px')
    assert.equal(sixteen?.value, '16px')
  })

  it('falls back to the scale own unit at the low window without a current value', () => {
    const chips = Chips.chipsForField(padding, design)
    const labels = chips.map((chip) => chip.label)
    assert.ok(labels.includes('0.25rem'), 'the first step in rem')
    assert.ok(labels.includes('1rem'), 'the fourth step in rem')
    assert.ok(!labels.includes('12px'), 'no px without a field unit')
    assert.ok(labels.includes('0'), 'the zero extra still there')
  })

  it('leaves a field outside the token vocabulary to its static list, in order', () => {
    const chips = Chips.chipsForField(maxWidth, design, '480px')
    assert.deepEqual(
      chips.map((chip) => chip.label),
      ['480px', '768px', '1200px'],
    )
  })

  it('keeps the semantic extras the scale does not carry', () => {
    const chips = Chips.chipsForField(borderRadius, design, '8px')
    const labels = chips.map((chip) => chip.label)
    assert.ok(labels.includes('9999px'), 'the pill radius survives')
    assert.ok(labels.includes('0'), 'the zero extra')
    assert.ok(labels.includes('8px'), 'the current step')
    // no duplicate: a scale value the static list also carries appears once
    assert.equal(labels.filter((label) => label === '8px').length, 1)
  })

  it('leaves a field without a token kind to its static list, in order', () => {
    const chips = Chips.chipsForField(fontWeight, design)
    assert.deepEqual(
      chips.map((chip) => chip.label),
      ['400', '500', '600', '700'],
    )
  })

  it('labels a font chip with the family name and writes the whole stack', () => {
    const chips = Chips.chipsForField(fontFamily, design)
    const sans = chips.find((chip) => chip.label === 'sans')
    assert.ok(sans, 'a chip named sans')
    assert.equal(
      sans?.value,
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
    )
    const serif = chips.find((chip) => chip.label === 'serif')
    assert.equal(serif?.value, 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif')
  })

  it('never returns more than ten chips', () => {
    for (const field of [padding, maxWidth, fontFamily, fontWeight]) {
      assert.ok(Chips.chipsForField(field, design, '16px').length <= 10)
    }
  })

  it('drops a static extra whose value is on the scale in another unit', () => {
    // the padding list carries 4px, which the space scale holds as 0.25rem
    const chips = Chips.chipsForField(padding, design, '16px')
    const labels = chips.map((chip) => chip.label)
    assert.ok(labels.includes('4px'), 'the value is there, once')
    assert.equal(labels.filter((label) => label === '4px').length, 1)
  })

  it('shows one chip for two steps that hold the same value', () => {
    const edited = { ...design, space: { ...design.space, '4': '2rem' } }
    const chips = Chips.chipsForField(padding, edited, '2rem')
    const labels = chips.map((chip) => chip.label)
    // space-4 was set to 2rem, which space-8 already holds: one chip, not two
    assert.equal(labels.filter((label) => label === '2rem').length, 1)
  })
})

describe('design chips: badge token', () => {
  it('prefers the node signal over a value match', () => {
    const node = {
      id: 'n1',
      type: 'button' as const,
      name: 'b1',
      props: {},
      style: { padding: '2rem' },
      tokens: { padding: 'space-4' },
      animation: null,
      interactions: [],
      children: [],
    }
    assert.equal(Chips.resolveFieldToken(design, node, padding, '2rem'), 'space-4')
  })

  it('falls back to a value match when the node carries no signal', () => {
    assert.equal(Chips.resolveFieldToken(design, null, padding, '1rem'), 'space-4')
  })

  it('has no token for an off-scale value', () => {
    assert.equal(Chips.resolveFieldToken(design, null, padding, '3px'), undefined)
  })

  it('ignores a signal whose ref does not resolve', () => {
    const node = {
      id: 'n2',
      type: 'button' as const,
      name: 'b2',
      props: {},
      style: { padding: '1rem' },
      tokens: { padding: 'space-evil' },
      animation: null,
      interactions: [],
      children: [],
    }
    assert.equal(Chips.resolveFieldToken(design, node, padding, '1rem'), 'space-4')
  })
})

describe('design chips: the review-findings pass', () => {
  it('emits the scale chips in ascending value order', () => {
    const chips = Chips.chipsForField(padding, design, '16px')
    assert.deepEqual(
      chips.map((chip) => chip.label),
      ['4px', '8px', '12px', '16px', '20px', '24px', '28px', '32px', '0'],
    )
  })

  it('caps the font chips at ten', () => {
    const families: Record<string, string[]> = {}
    for (let index = 1; index <= 14; index += 1)
      families[`fam${index}`] = [`Fam${index}`, 'sans-serif']
    const many = { ...design, font: { families } }
    assert.equal(Chips.chipsForField(fontFamily, many).length, 10)
  })

  it('caps the non-length steps and keeps their labels unique', () => {
    const steps: Record<string, string> = {}
    for (let index = 1; index <= 14; index += 1) steps[`s${index}`] = `none${index}`
    const many = { ...design, space: steps }
    const chips = Chips.chipsForField(padding, many)
    assert.equal(chips.length, 10, 'the cap holds on the extras path')
    assert.equal(new Set(chips.map((chip) => chip.label)).size, chips.length, 'no duplicate labels')
  })

  it('shows one chip for two non-length steps with the same value', () => {
    const many = { ...design, space: { a: 'none', b: 'none' } }
    const chips = Chips.chipsForField(padding, many)
    assert.equal(chips.filter((chip) => chip.label === 'none').length, 1)
  })

  it('never badges a value that belongs to another kind scale', () => {
    const stack = 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif'
    assert.equal(Chips.resolveFieldToken(design, null, padding, stack), undefined)
  })

  it('badges a color field on an exact shade', () => {
    const [[name, value]] = Object.entries(design.color)
    assert.equal(Chips.resolveFieldToken(design, null, color, value), `color-${name}`)
  })

  it('chips the color kind without any raw value as a label', () => {
    // the earlier ruling was no chips at all; the swatch pass replaced it:
    // named chips carrying the color as a dot, never a raw oklch label
    const chips = Chips.chipsForField(color, design, design.color['blue-500'])
    assert.ok(chips.length > 0, 'the field has chips now')
    assert.ok(
      chips.every((chip) => chip.swatch),
      'every chip carries its color',
    )
    assert.ok(!chips.some((chip) => chip.label.startsWith('oklch')), 'no raw value labels')
  })

  it('keeps a static extra whose step sits outside the current window', () => {
    // the window moved up to 200px; 4px is a scale step but no chip shows it,
    // so the static extra must stay reachable (the task-2 ruling)
    const chips = Chips.chipsForField(padding, design, '200px')
    assert.ok(chips.map((chip) => chip.label).includes('4px'), 'the low extra survives')
  })
})

describe('design chips: the text scale', () => {
  const fontSize: StyleField = {
    prop: 'fontSize',
    labelKey: 'style.fontSize',
    kind: 'text',
    unit: true,
    tokenKind: 'text',
    quick: [],
  }

  it('chips the fontSize from the text scale in the field unit', () => {
    const chips = Chips.chipsForField(fontSize, design, '16px')
    const labels = chips.map((chip) => chip.label)
    // the steps around 16px, converted to px
    assert.ok(labels.includes('12px'), 'the xs step')
    assert.ok(labels.includes('16px'), 'the base step')
    assert.ok(labels.includes('18px'), 'the lg step')
    // a click writes the shown value
    const twelve = chips.find((chip) => chip.label === '12px')
    assert.equal(twelve?.value, '12px')
  })

  it('badges a fontSize on its text step', () => {
    assert.equal(Chips.resolveFieldToken(design, null, fontSize, design.text.base), 'text-base')
    assert.equal(Chips.applyFieldWrite(design, fontSize, '1.05rem'), '1rem')
  })
})

describe('design chips: name-labelled kinds', () => {
  const shadow: StyleField = {
    prop: 'boxShadow',
    labelKey: 'style.boxShadow',
    kind: 'text',
    tokenKind: 'shadow',
    quick: ['none'],
  }

  it('labels a shadow chip with the step name and writes the step value', () => {
    const chips = Chips.chipsForField(shadow, design)
    const sm = chips.find((chip) => chip.label === 'sm')
    assert.ok(sm, 'a chip named sm')
    assert.equal(sm?.value, design.shadow.sm)
    // the long css value never becomes a chip label
    assert.ok(!chips.some((chip) => chip.label.length > 24))
  })

  it('badges a shadow field on an exact step value', () => {
    const value = design.shadow.md
    assert.equal(Chips.resolveFieldToken(design, null, shadow, value), 'shadow-md')
  })

  it('does not snap a shadow value', () => {
    const value = design.shadow.md
    assert.equal(Chips.applyFieldWrite(design, shadow, value), value)
  })
})

describe('design chips: the color swatches', () => {
  it('chips the current value own family, named with a swatch', () => {
    const chips = Chips.chipsForField(color, design, design.color['blue-500'])
    const labels = chips.map((chip) => chip.label)
    assert.ok(labels.includes('blue-500'), 'the current shade')
    assert.ok(labels.includes('blue-100'), 'its family around it')
    assert.ok(labels.includes('blue-900'))
    // no other family leaks in
    assert.ok(!labels.includes('red-500'))
    // each chip carries the color it writes
    const blue500 = chips.find((chip) => chip.label === 'blue-500')
    assert.equal(blue500?.value, design.color['blue-500'])
    assert.equal(blue500?.swatch, design.color['blue-500'])
    // a click writes the value, not the label
    assert.ok(chips.length <= 10)
  })

  it('chips the family nearest the typed value, not the first one', () => {
    // an off-palette saturated blue: the blue family is the honest answer
    const blue = Chips.chipsForField(color, design, '#2563eb')
    assert.ok(blue.length > 0)
    assert.ok(blue.every((chip) => chip.label.startsWith('blue-')))
    // a warm off-palette value lands on the warm families, not the blue ones
    const warm = Chips.chipsForField(color, design, '#b45309')
    assert.ok(warm.length > 0)
    assert.ok(!warm.some((chip) => chip.label.startsWith('blue-')))
    assert.ok(warm.every((chip) => chip.swatch))
    // an unparseable value keeps the old first-family behaviour
    const gray = Chips.chipsForField(color, design, 'not-a-color')
    assert.ok(gray.length > 0)
  })
})

describe('design chips: the container dimensions', () => {
  const maxWidth: StyleField = {
    prop: 'maxWidth',
    labelKey: 'style.maxWidth',
    kind: 'text',
    unit: true,
    tokenKind: 'size',
    quick: ['480px', '768px', '1200px'],
  }

  it('chips the size scale around the value, keeping the extras', () => {
    // steps past the default 24rem grid, the way an edited or imported scale
    const custom = { ...design, size: { ...design.size, '400': '25rem', '448': '28rem' } }
    const chips = Chips.chipsForField(maxWidth, custom, '25rem')
    const labels = chips.map((chip) => chip.label)
    assert.ok(labels.includes('25rem'), 'the imported step')
    assert.ok(labels.includes('480px'), 'the semantic extra stays')
  })

  it('badges a dimension written on a size step', () => {
    const custom = { ...design, size: { ...design.size, '400': '25rem' } }
    assert.equal(Chips.resolveFieldToken(custom, null, maxWidth, '25rem'), 'size-400')
  })
})

describe('design chips: unit conversion', () => {
  it('converts the amount when the unit changes', () => {
    assert.equal(Chips.convertLength('2rem', 'px'), '32px')
    assert.equal(Chips.convertLength('16px', 'rem'), '1rem')
    assert.equal(Chips.convertLength('1.5rem', 'rem'), '1.5rem')
  })

  it('keeps the amount for a unit it cannot convert between', () => {
    // a percentage is a share of the parent: there is no basis to re-express it
    assert.equal(Chips.convertLength('2rem', '%'), '2%')
    assert.equal(Chips.convertLength('50%', 'px'), '50px')
  })

  it('leaves a non-length value untouched', () => {
    assert.equal(Chips.convertLength('auto', 'rem'), 'auto')
    assert.equal(Chips.convertLength('', 'px'), '')
  })
})

describe('design chips: smart write', () => {
  it('snaps a value inside the tolerance to its step', () => {
    assert.equal(Chips.applyFieldWrite(design, padding, '16.5px'), '16px')
  })

  it('keeps a value outside the tolerance as typed', () => {
    assert.equal(Chips.applyFieldWrite(design, padding, '99rem'), '99rem')
  })

  it('passes a non-length value through untouched', () => {
    assert.equal(Chips.applyFieldWrite(design, padding, 'auto'), 'auto')
    assert.equal(Chips.applyFieldWrite(design, fontWeight, '650'), '650')
  })
})
