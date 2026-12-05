import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

/** The chrome factory reads the saved custom workspace through a ref that the
 *  store seeds at boot. A regression there hides the saved workspace after a
 *  reload: the menu never offers it and applyWorkspace silently no-ops. This
 *  file runs in its own process, so it can control localStorage before the
 *  store module is imported and observe the real boot wiring. */

type FakeStorage = Storage & { map: Map<string, string> }

function fakeStorage(seed: Record<string, string>): FakeStorage {
  const map = new Map<string, string>(Object.entries(seed))
  const storage = {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, String(value)),
    removeItem: (key: string) => void map.delete(key),
    clear: () => map.clear(),
    key: (index: number) => [...map.keys()][index] ?? null,
    get length() {
      return map.size
    },
  }
  return storage as FakeStorage
}

const CUSTOM_LAYOUT = {
  panels: { left: true, right: false },
  widths: { left: 320, right: 288 },
  gridOverlay: true,
  leftTab: 'content',
  rightTab: 'outline',
  density: 'comfortable',
  panelFontScale: 1.1,
}

describe('editor store boot wiring', () => {
  it('offers the saved custom workspace and can apply it after a reload', async () => {
    const storage = fakeStorage({
      'qitma-workspaces': JSON.stringify({ activeId: 'custom', custom: CUSTOM_LAYOUT }),
    })
    ;(globalThis as { localStorage: Storage }).localStorage = storage

    const { useEditorStore } = await import('./store.ts')
    const state = useEditorStore.getState()

    const custom = state.workspacePresets().find((preset) => preset.id === 'custom')
    assert.ok(custom, 'the saved custom workspace is missing from the presets')
    assert.equal(state.hasCustomWorkspace, true)

    assert.equal(state.applyWorkspace('custom'), true)
    assert.equal(useEditorStore.getState().activeWorkspaceId, 'custom')
    assert.equal(useEditorStore.getState().panelFontScale, CUSTOM_LAYOUT.panelFontScale)
  })
})
