import { useId, useMemo, useRef } from 'react'
import { localeDir } from '../editor/chromePrefs.ts'
import { useEditorStore } from '../editor/store.ts'
import { useI18n } from '../editor/useI18n.ts'
import { PaletteResults } from './PaletteResults'
import { buildPaletteCommands } from './paletteCommands.ts'
import { paletteOptionId } from './paletteIds.ts'
import { useDialogFocus } from './useDialogFocus.ts'
import { usePalette } from './usePalette.ts'
import { usePaletteDeps } from './usePaletteDeps.ts'

export function CommandPalette() {
  const open = useEditorStore((s) => s.paletteOpen)
  const setOpen = useEditorStore((s) => s.setPaletteOpen)
  if (!open) return null
  return <PaletteDialog onClose={() => setOpen(false)} />
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const { t, locale } = useI18n()
  const deps = usePaletteDeps()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useDialogFocus(dialogRef)

  const commands = useMemo(() => buildPaletteCommands(deps, onClose), [deps, onClose])
  const palette = usePalette({
    commands,
    onClose,
    onRun: (command) => command.run(),
    inputRef,
    listRef,
  })
  const listId = useId()
  const titleId = useId()

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-neutral-950/40 p-4 pt-[12vh] backdrop-blur-sm"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        dir={localeDir(locale)}
        className="flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl dark:border-neutral-700 dark:bg-neutral-900"
      >
        <h2 id={titleId} className="sr-only">
          {t('palette.title')}
        </h2>
        <div className="border-b border-neutral-200 p-2 dark:border-neutral-700">
          <input
            ref={inputRef}
            value={palette.query}
            onChange={(event) => palette.changeQuery(event.target.value)}
            onKeyDown={palette.onKeyDown}
            placeholder={t('palette.placeholder')}
            aria-label={t('palette.placeholder')}
            role="combobox"
            aria-expanded={palette.visible.length > 0}
            aria-controls={listId}
            aria-activedescendant={
              palette.visible[palette.active]
                ? paletteOptionId(listId, palette.visible[palette.active].id)
                : undefined
            }
            autoComplete="off"
            className="w-full rounded-lg bg-transparent px-3 py-2 text-sm outline-none placeholder:text-neutral-500 dark:placeholder:text-neutral-400"
          />
        </div>
        <div
          ref={listRef}
          id={listId}
          className="min-h-0 flex-1 overflow-y-auto p-1"
          role="listbox"
          aria-label={t('palette.title')}
        >
          <PaletteResults
            commands={palette.visible}
            active={palette.active}
            emptyLabel={t('palette.empty')}
            listId={listId}
            onRun={palette.runAt}
            onActiveChange={palette.setActive}
          />
        </div>
      </div>
    </div>
  )
}
