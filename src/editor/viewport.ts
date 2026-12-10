export type Device = 'desktop' | 'tablet' | 'phone'

import type { Design } from './designTokens.ts'

export const DEVICES: readonly Device[] = ['desktop', 'tablet', 'phone']

export const DEVICE_WIDTHS: Record<Device, number> = {
  desktop: 1280,
  tablet: 768,
  phone: 390,
}

export const DEVICE_LABELS: Record<Device, string> = {
  desktop: 'حاسوب',
  tablet: 'لوحي',
  phone: 'هاتف',
}

/** The screen step each device reads from the design. */
const DEVICE_SCREEN: Record<Device, string> = {
  desktop: 'xl',
  tablet: 'md',
  phone: 'sm',
}

/** The root font size the editor assumes when it converts rem to px. */
const ROOT_FONT_PX = 16

/** The widest canvas a device may take from the screen scale. The steps are
 *  user-editable free text sanitized only up to 9999rem, which would be a
 *  160,000px layout box: a canvas wider than this is not an editor. */
export const MAX_DEVICE_PX = 4000

/** The canvas width of each device from the project's screen scale.
 *  A step that is missing, not a length, or not positive falls back to the
 *  fixed width for THAT device — never a shared value, never NaN — and a
 *  legal-but-absurd step is clamped to MAX_DEVICE_PX. */
export function deviceWidths(design: Design): Record<Device, number> {
  const widths = { ...DEVICE_WIDTHS }
  for (const device of DEVICES) {
    const step = design.screen[DEVICE_SCREEN[device]]
    if (typeof step !== 'string') continue
    const match = /^(-?\d*\.?\d+)(px|rem|em|pt)?$/.exec(step.trim())
    if (!match) continue
    const amount = Number(match[1])
    if (!Number.isFinite(amount) || amount <= 0) continue
    const unit = match[2] ?? ''
    // only units the editor can compare: a vw/% step is not a canvas width
    const px =
      unit === 'px' || unit === '' ? amount : unit === 'rem' ? amount * ROOT_FONT_PX : undefined
    if (px === undefined) continue
    widths[device] = Math.min(MAX_DEVICE_PX, Math.round(px))
  }
  return widths
}

export const VIEWPORT_STORAGE_KEY = 'qitma-viewport'
export const ZOOM_MIN = 0.5
export const ZOOM_MAX = 1.5
export const ZOOM_STEP = 0.1
export const ZOOM_DEFAULT = 1

export type ViewportPrefs = {
  device: Device
  zoom: number
}

export function isDevice(value: unknown): value is Device {
  return value === 'desktop' || value === 'tablet' || value === 'phone'
}

export function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return ZOOM_DEFAULT
  const snapped = Math.round(value / ZOOM_STEP) * ZOOM_STEP
  const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, snapped))
  return Math.round(clamped * 10) / 10
}

export function parseViewportPrefs(raw: string | null): ViewportPrefs {
  if (!raw) return { device: 'desktop', zoom: ZOOM_DEFAULT }
  try {
    const parsed = JSON.parse(raw) as { device?: unknown; zoom?: unknown }
    return {
      device: isDevice(parsed.device) ? parsed.device : 'desktop',
      zoom: typeof parsed.zoom === 'number' ? clampZoom(parsed.zoom) : ZOOM_DEFAULT,
    }
  } catch {
    return { device: 'desktop', zoom: ZOOM_DEFAULT }
  }
}

export function serializeViewportPrefs(prefs: ViewportPrefs): string {
  return JSON.stringify({ device: prefs.device, zoom: clampZoom(prefs.zoom) })
}

export function loadViewportPrefs(
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined'
    ? null
    : localStorage,
): ViewportPrefs {
  if (!storage) return { device: 'desktop', zoom: ZOOM_DEFAULT }
  try {
    return parseViewportPrefs(storage.getItem(VIEWPORT_STORAGE_KEY))
  } catch {
    return { device: 'desktop', zoom: ZOOM_DEFAULT }
  }
}

export function saveViewportPrefs(
  prefs: ViewportPrefs,
  storage: Pick<Storage, 'setItem'> | null = typeof localStorage === 'undefined'
    ? null
    : localStorage,
): void {
  if (!storage) return
  try {
    storage.setItem(VIEWPORT_STORAGE_KEY, serializeViewportPrefs(prefs))
  } catch {
    /* ignore quota / private-mode errors */
  }
}
