import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { localeDir } from '../editor/chromePrefs.ts'
import { filterCommands, nextCommandIndex } from '../editor/commands.ts'
import { useEditorStore } from '../editor/store.ts'
import { useI18n } from '../editor/useI18n.ts'
import { useProjectIO } from './useProjectIO.ts'
import { buildPaletteCommands } from './paletteCommands.ts'

export function CommandPalette() {
  const open = useEditorStore((s) => s.paletteOpen)
  const setOpen = useEditorStore((s) => s.setPaletteOpen)
  if (!open) return null
  return <PaletteDialog onClose={() => setOpen(false)} />
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n()
  const io = useProjectIO()
  const addBlock = useEditorStore((s) => s.addBlock)
  const addPage = useEditorStore((s) => s.addPage)
  const togglePanel = useEditorStore((s) => s.togglePanel)
  const toggleGridOverlay = useEditorStore((s) => s.toggleGridOverlay)
  const toggleTimeline = useEditorStore((s) => s.toggleTimeline)
  const setWorkspace = useEditorStore((s) => s.setWorkspace)
  const setZoom = useEditorStore((s) => s.setZoom)
  const locale = useEditorStore((s) => s.locale)
  const applyWorkspace = useEditorStore((s) => s.applyWorkspace)
  const saveCustomWorkspace = useEditorStore((s) => s.saveCustomWorkspace)
  const workspacePresets = useEditorStore((s) => s.workspacePresets)
  const setDensity = useEditorStore((s) => s.setDensity)
  const project = useEditorStore((s) => s.project)
  const insertComponent = useEditorStore((s) => s.insertComponent)
  const insertAsset = useEditorStore((s) => s.insertAsset)
  const createComponentFromSelected = useEditorStore((s) => s.createComponentFromSelected)
  const setRightTab = useEditorStore((s) => s.setRightTab)
  const setLeftTab = useEditorStore((s) => s.setLeftTab)
  const setPanelVisible = useEditorStore((s) => s.setPanelVisible)

  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const listId = useId()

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

  const visible = useMemo(() => filterCommands(commands, query), [commands, query])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    const item = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)
    item?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const runAt = (index: number) => {
    const command = visible[index]
    if (!command || command.disabled) return
    command.run()
  }

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((current) => nextCommandIndex(visible, current, event.key === 'ArrowDown' ? 1 : -1))
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      runAt(active)
    }
  }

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
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            placeholder={t('palette.placeholder')}
            aria-label={t('palette.placeholder')}
            role="combobox"
            aria-expanded={visible.length > 0}
            aria-controls={listId}
            aria-activedescendant={
              visible[active] ? `${listId}-option-${visible[active].id}` : undefined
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
          {visible.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-neutral-500">{t('palette.empty')}</p>
          ) : (
            visible.map((command, index) => (
              <button
                key={command.id}
                type="button"
                role="option"
                aria-selected={index === active}
                data-index={index}
                disabled={command.disabled}
                onPointerEnter={() => setActive(index)}
                onClick={() => runAt(index)}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-start text-sm ${
                  index === active
                    ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                    : 'text-neutral-700 dark:text-neutral-200'
                } disabled:opacity-40`}
              >
                <span className="flex-1 truncate">{command.label}</span>
                {command.group ? (
                  <span
                    className={`shrink-0 text-[11px] ${
                      index === active
                        ? 'text-white/70 dark:text-neutral-900/60'
                        : 'text-neutral-400'
                    }`}
                  >
                    {command.group}
                  </span>
                ) : null}
                {command.shortcut ? (
                  <kbd
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[11px] ${
                      index === active
                        ? 'border-white/40 text-white/80 dark:border-neutral-900/40 dark:text-neutral-900/70'
                        : 'border-neutral-300 text-neutral-500 dark:border-neutral-600'
                    }`}
                  >
                    {command.shortcut}
                  </kbd>
                ) : null}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
