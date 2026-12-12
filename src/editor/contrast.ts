/** WCAG 2.x contrast for the editor chrome: the relative luminance of an sRGB
 *  color and the ratio between two of them. The neutral scale below is what a
 *  browser paints for Tailwind v4's oklch neutral (measured in Chromium), so
 *  the numbers here are the ones the user really sees. */

export const AA_TEXT_MIN = 4.5

export const NEUTRAL = {
  '50': '#fafafa',
  '100': '#f5f5f5',
  '200': '#e5e5e5',
  '300': '#d4d4d4',
  '400': '#a1a1a1',
  '500': '#737373',
  '600': '#525252',
  '700': '#404040',
  '800': '#262626',
  '900': '#171717',
  '950': '#0a0a0a',
} as const

function channels(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  const full =
    value.length === 3
      ? value
          .split('')
          .map((part) => part + part)
          .join('')
      : value
  return [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16) / 255) as [
    number,
    number,
    number,
  ]
}

export function relativeLuminance(hex: string): number {
  const [red, green, blue] = channels(hex).map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground)
  const second = relativeLuminance(background)
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}

export function meetsAaText(foreground: string, background: string): boolean {
  return contrastRatio(foreground, background) >= AA_TEXT_MIN
}
