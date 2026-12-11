import type { EditorLayout } from './layoutPrefs.ts'
import type { DropIntent } from './tree.ts'
import type { EditorState, EditorTheme, Locale, WorkspaceMode } from './store.ts'
import { createLayoutActions, type LayoutDeps } from './storeLayout.ts'

type SetState = (patch: Partial<EditorState>) => void
type GetState = () => EditorState

export type ChromeDeps = {
  persistLayout: (state: EditorState) => void
  persistChrome: (theme: EditorTheme, locale: Locale) => void
  resetCoalesce: () => void
  customWorkspace: { current: EditorLayout | null }
}

/** Modals, workspace mode, drop preview, timeline and theme; the layout and
 *  workspace actions live in createLayoutActions. */
export function createChromeActions(set: SetState, get: GetState, deps: ChromeDeps) {
  return {
    setPaletteOpen: (paletteOpen: boolean) => set({ paletteOpen }),
    setShortcutsOpen: (shortcutsOpen: boolean) => set({ shortcutsOpen }),
    setPublishOpen: (publishOpen: boolean) => set({ publishOpen }),

    setWorkspace: (workspace: WorkspaceMode) => {
      deps.resetCoalesce()
      if (workspace === 'preview') {
        set({
          paletteOpen: false,
          shortcutsOpen: false,
          publishOpen: false,
          styleClipboard: null,
        })
        set({
          workspace,
          selectedId: null,
          dropPreview: null,
          lastInsertError: null,
          timelineOpen: false,
          playhead: 0,
        })
        return
      }
      set({ workspace })
    },

    ...createLayoutActions(set, get, {
      persistLayout: deps.persistLayout,
      customWorkspace: deps.customWorkspace,
    } satisfies LayoutDeps),

    setDropPreview: (dropPreview: DropIntent | null) => set({ dropPreview }),
    setTimelineOpen: (timelineOpen: boolean) =>
      set({ timelineOpen, playhead: timelineOpen ? get().playhead : 0 }),
    toggleTimeline: () => {
      const open = !get().timelineOpen
      set({ timelineOpen: open, playhead: open ? get().playhead : 0 })
    },
    setPlayhead: (seconds: number) => set({ playhead: Math.max(0, seconds) }),

    setTheme: (theme: EditorTheme) => {
      deps.persistChrome(theme, get().locale)
      set({ theme })
    },
    setLocale: (locale: Locale) => {
      deps.persistChrome(get().theme, locale)
      set({ locale })
    },
  }
}
