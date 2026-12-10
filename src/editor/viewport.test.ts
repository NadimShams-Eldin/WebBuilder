import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  clampZoom,
  DEVICE_WIDTHS,
  deviceWidths,
  loadViewportPrefs,
  MAX_DEVICE_PX,
  parseViewportPrefs,
  saveViewportPrefs,
  serializeViewportPrefs,
  VIEWPORT_STORAGE_KEY,
  ZOOM_MAX,
  ZOOM_MIN,
} from './viewport.ts'
import { defaultDesign } from './designTokens.ts'

describe('deviceWidths', () => {
  const design = defaultDesign()

  it('reads the default screen scale: 1280/768/640', () => {
    assert.deepEqual(deviceWidths(design), { desktop: 1280, tablet: 768, phone: 640 })
  })

  it('reads a custom step in the device value', () => {
    const custom = { ...design, screen: { ...design.screen, sm: '20rem', md: '60rem' } }
    assert.equal(deviceWidths(custom).phone, 320)
    assert.equal(deviceWidths(custom).tablet, 960)
  })

  it('clamps an oversized step to the documented device maximum', () => {
    // the screen steps are user-editable free text: 9999rem is a legal sanitized
    // value and would otherwise make the canvas a 160k-pixel layout box
    const huge = { ...design, screen: { ...design.screen, sm: '9999rem' } }
    assert.equal(deviceWidths(huge).phone, MAX_DEVICE_PX)
  })

  it('falls back per device for a step that is not a positive length', () => {
    for (const sm of ['50vw', 'abc', '0px', '-20px']) {
      const bad = { ...design, screen: { ...design.screen, sm } }
      assert.equal(deviceWidths(bad).phone, DEVICE_WIDTHS.phone, 'the ' + sm + ' step')
    }
    // a deleted step falls back too
    const rest = { ...design.screen }
    delete rest.sm
    assert.equal(deviceWidths({ ...design, screen: rest }).phone, DEVICE_WIDTHS.phone)
  })
})

describe('clampZoom', () => {
  it('snaps to tenths and stays within bounds', () => {
    assert.equal(clampZoom(1), 1)
    assert.equal(clampZoom(0.55), 0.6)
    assert.equal(clampZoom(0.49), ZOOM_MIN)
    assert.equal(clampZoom(1.51), ZOOM_MAX)
    assert.equal(clampZoom(Number.NaN), 1)
  })
})

describe('viewport prefs', () => {
  it('parses stored device and zoom', () => {
    assert.deepEqual(parseViewportPrefs(null), { device: 'desktop', zoom: 1 })
    assert.deepEqual(parseViewportPrefs('{"device":"phone","zoom":0.8}'), {
      device: 'phone',
      zoom: 0.8,
    })
    assert.deepEqual(parseViewportPrefs('not-json'), { device: 'desktop', zoom: 1 })
    assert.deepEqual(parseViewportPrefs('{"device":"watch","zoom":9}'), {
      device: 'desktop',
      zoom: ZOOM_MAX,
    })
  })

  it('round-trips through a storage stub', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
    }
    saveViewportPrefs({ device: 'tablet', zoom: 1.2 }, storage)
    assert.equal(
      store.get(VIEWPORT_STORAGE_KEY),
      serializeViewportPrefs({ device: 'tablet', zoom: 1.2 }),
    )
    assert.deepEqual(loadViewportPrefs(storage), { device: 'tablet', zoom: 1.2 })
  })

  it('keeps distinct device widths', () => {
    assert.equal(DEVICE_WIDTHS.desktop > DEVICE_WIDTHS.tablet, true)
    assert.equal(DEVICE_WIDTHS.tablet > DEVICE_WIDTHS.phone, true)
  })
})
