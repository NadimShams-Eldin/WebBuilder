import { clampZoom, saveViewportPrefs } from './viewport.ts'
import type { EditorState } from './store.ts'
import type { Device } from './store.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState

/** Viewport actions (device + zoom), extracted from the store creator. */
export function createViewportActions(set: SetState, get: GetState) {
  return {
    setDevice: (device: Device) => {
      saveViewportPrefs({ device, zoom: get().zoom })
      set({ device })
    },

    setZoom: (zoom: number) => {
      const next = clampZoom(zoom)
      saveViewportPrefs({ device: get().device, zoom: next })
      set({ zoom: next })
    },
  }
}
