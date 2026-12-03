import { useId, useMemo, useRef } from 'react'
import { localeDir } from '../editor/chromePrefs.ts'
import { useEditorStore } from '../editor/store.ts'
import { useI18n } from '../editor/useI18n.ts'
import { useProjectIO } from './useProjectIO.ts'
import { buildPaletteCommands } from './paletteCommands.ts'
import { PaletteResults } from './PaletteResults'
import { usePalette } from './usePalette.ts'

export function CommandPalette() {
  const open = useEditorStore((s) => s.paletteOpen)
  const setOpen = useEditorStore((s) => s.setPaletteOpen)
  if (!open) return null
  return <PaletteDialog onClose={() => setOpen(false)} />
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const { t, locale } = useI18n()
  const io = useProjectIO()
  const project = useEditorStore((s) => s.project)
  const addBlock = useEditorStore((s) => s.addBlock)
  const addPage = useEditorStore((s) => s.addPage)
  const togglePanel = useEditorStore((s) => s.togglePanel)
  const toggleGridOverlay = useEditorStore((s) => s.toggleGridOverlay)
  const toggleTimeline = useEditorStore((s) => s.toggleTimeline)
  const setWorkspace = useEditorStore((s) => s.setWorkspace)
  const setZoom = useEditorStore((s) => s.setZoom)
  const applyWorkspace = useEditorStore((s) => s.applyWorkspace)
  const saveCustomWorkspace = useEditorStore((s) => s.saveCustomWorkspace)
  const workspacePresets = useEditorStore((s) => s.workspacePresets)
  const setDensity = useEditorStore((s) => s.setDensity)
  const insertComponent = useEditorStore((s) => s.insertComponent)
  const insertAsset = useEditorStore((s) => s.insertAsset)
  const createComponentFromSelected = useEditorStore((s) => s.createComponentFromSelected)
  const setRightTab = useEditorStore((s) => s.setRightTab)
  const setLeftTab = useEditorStore((s) => s.setLeftTab)
  const setPanelVisible = useEditorStore((s) => s.setPanelVisible)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const commands = useMemo(
    () =>
      buildPaletteCommands(
        {
          t,
          project,
          workspacePresets,
          io,
          prompt: (message) => window.prompt(message),
          addBlock,
          addPage,
          applyWorkspace,
          createComponentFromSelected,
          insertAsset,
          insertComponent,
          saveCustomWorkspace,
          setDensity,
          setLeftTab,
          setPanelVisible,
          setRightTab,
          setWorkspace,
          setZoom,
          toggleGridOverlay,
          togglePanel,
          toggleTimeline,
        },
        onClose,
      ),
    [
      addBlock,
      addPage,
      applyWorkspace,
      createComponentFromSelected,
      insertAsset,
      insertComponent,
      io,
      onClose,
      project,
      saveCustomWorkspace,
      setDensity,
      setLeftTab,
      setPanelVisible,
      setRightTab,
      setZoom,
      setWorkspace,
      t,
      toggleGridOverlay,
      togglePanel,
      toggleTimeline,
      workspacePresets,
    ],
  )

  const palette = usePalette({
    commands,
    onClose,
    onRun: (command) => command.run(),
    inputRef,
    listRef,
  })
  const visible = palette.visible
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
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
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
            aria-expanded={visible.length > 0}
            aria-controls={listId}
            aria-activedescendant={
              visible[palette.active] ? `${listId}-option-${visible[palette.active].id}` : undefined
            }
            autoComplete="off"
            className="w-full rounded-lg bg-transparent px-3 py-2 text-sm outline-none placeholder:text-neutral-400"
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
            commands={visible}
            active={palette.active}
            emptyLabel={t('palette.empty')}
            onRun={palette.runAt}
            onActiveChange={palette.setActive}
          />
        </div>
      </div>
    </div>
  )
}
