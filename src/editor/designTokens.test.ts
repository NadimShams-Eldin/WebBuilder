import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import {
  attachTokens,
  defaultDesign,
  designIsDefault,
  formatNumber,
  parseTailwindTheme,
  resolveTokenValue,
  snapToScale,
  tokenForValue,
} from './designTokens.ts'
import { createNode } from './createNode.ts'

const theme = readFileSync('node_modules/tailwindcss/theme.css', 'utf8')

/** The font stack as the installed theme declares it, normalized by hand.
 *
 *  This is a second, independent reading of the source (the production parser
 *  reads the theme block with its own regexes), so the two cross-check each
 *  other instead of sharing one implementation.
 */
function fontStackFromTheme(css: string): string {
  const declaration = /--font-sans:\s*([^;]+);/.exec(css)
  assert.ok(declaration)
  return declaration[1]
    .split(',')
    .map((part) => part.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean)
    .map((name) => (/\s/.test(name) ? `"${name}"` : name))
    .join(', ')
}

describe('design tokens: the container dimensions', () => {
  it('tags a width and a maxWidth from the size scale', () => {
    const design = defaultDesign()
    const node = createNode('container', 'c_dim')
    node.style = { width: '24rem', maxWidth: '24rem' }
    assert.deepEqual(attachTokens(design, node).tokens, { width: 'size-96', maxWidth: 'size-96' })
  })
})

describe('design tokens: the text scale', () => {
  it('parses the text sizes out of the installed theme', () => {
    const design = defaultDesign()
    assert.equal(design.text.xs, '0.75rem')
    assert.equal(design.text.base, '1rem')
    assert.ok(Object.keys(design.text).length >= 11, 'the theme carries a full text scale')
    // its own scale: the text steps carry names the spacing grid does not have
    // (some VALUES coincide with spacing steps, but the maps are distinct)
    assert.ok(Object.hasOwn(design.text, 'base'))
    assert.ok(!Object.hasOwn(design.space, 'base'))
    assert.notEqual(design.text, design.space)
  })

  it('resolves and matches a text token', () => {
    const design = defaultDesign()
    assert.equal(resolveTokenValue(design, 'text-lg'), design.text.lg)
    const node = createNode('heading', 'h_t')
    node.style = { fontSize: design.text.lg }
    assert.deepEqual(attachTokens(design, node).tokens, { fontSize: 'text-lg' })
  })
})

describe('design tokens', () => {
  it('parses the installed tailwind theme into the design shape', () => {
    const design = parseTailwindTheme(theme)
    assert.equal(resolveTokenValue(design, 'space-4'), '1rem')
    assert.equal(resolveTokenValue(design, 'space-16'), '4rem')
    assert.equal(resolveTokenValue(design, 'size-96'), '24rem')
    // No hand-written stack: the expectation comes from the installed theme,
    // so the parsed design, the committed default and the source all agree.
    const expectedSans = fontStackFromTheme(theme)
    assert.equal(resolveTokenValue(design, 'font-sans'), expectedSans)
    assert.equal(resolveTokenValue(defaultDesign(), 'font-sans'), expectedSans)
    assert.equal(resolveTokenValue(design, 'radius-lg'), '0.5rem')
    assert.equal(resolveTokenValue(design, 'screen-sm'), '40rem')
    assert.ok(resolveTokenValue(design, 'color-blue-500'))
    assert.equal(resolveTokenValue(design, 'space-999'), undefined)
  })

  it('reads the font stack out of the installed theme instead of a hardcoded table', () => {
    const declaration = /--font-sans:\s*([^;]+);/.exec(theme)
    assert.ok(declaration)
    const families = declaration[1]
      .split(',')
      .map((part) => part.trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean)
      .map((name) => (/\s/.test(name) ? `"${name}"` : name))
    assert.equal(resolveTokenValue(defaultDesign(), 'font-sans'), families.join(', '))
  })

  it('commits a default design identical to the parsed theme', () => {
    assert.deepEqual(defaultDesign(), parseTailwindTheme(theme))
    assert.equal(designIsDefault(defaultDesign()), true)
    assert.equal(designIsDefault({ ...defaultDesign(), space: { '4': '9rem' } }), false)
  })

  it('finds the token for an exact scale value and snaps nearby values', () => {
    const design = defaultDesign()
    assert.equal(tokenForValue(design, 'padding', '16px'), undefined) // 16px ≠ 1rem نصًا
    assert.equal(tokenForValue(design, 'padding', '1rem'), 'space-4')
    assert.equal(tokenForValue(design, 'width', '24rem'), 'size-96')
    assert.equal(
      tokenForValue(design, 'color', resolveTokenValue(design, 'color-blue-500')!),
      'color-blue-500',
    )
    assert.deepEqual(snapToScale(design, 'padding', '17px'), { value: '16px', token: 'space-4' })
    assert.deepEqual(snapToScale(design, 'padding', '3px'), { value: '3px' })
  })

  it('formats numbers without floating point artifacts', () => {
    // The artifacts a double-rounding formula produces: 0.10000000000000000555
    // must read as 0.1, and 2.0000000000000004 must read as 2.
    assert.equal(formatNumber(0.10000000000000000555), '0.1')
    assert.equal(formatNumber(2.0000000000000004), '2')
    // Four decimals at most, trailing zeros dropped.
    assert.equal(formatNumber(0.12345), '0.1235')
    assert.equal(formatNumber(1), '1')
    assert.equal(formatNumber(0), '0')
    // The rounding must happen once, on the decimal value itself: scaling by
    // 10000 first rounds a tie twice (0.00035 → 0.0004 instead of 0.0003).
    assert.equal(formatNumber(0.00035), '0.0003')
    assert.equal(formatNumber(1.99995), '1.9999')
    assert.equal(formatNumber(1000000000000000.5), '1000000000000000.5')
  })

  it('attaches a token signal only on exact scale matches', () => {
    const design = defaultDesign()
    const node = createNode('button', 'b_1')
    node.style = { padding: '1rem', color: '#ff0000', borderRadius: '0.5rem' }
    const tagged = attachTokens(design, node)
    assert.deepEqual(tagged.tokens, { padding: 'space-4', borderRadius: 'radius-lg' })
    assert.equal(tagged.style.color, '#ff0000') // غير مطابق: بلا إشارة
    const off = createNode('button', 'b_2')
    off.style = { padding: '3px' }
    assert.equal(attachTokens(design, off).tokens, undefined)
    const pixels = createNode('button', 'b_3')
    pixels.style = { padding: '16px' }
    assert.deepEqual(attachTokens(design, pixels).tokens, { padding: 'space-4' })
  })
})
