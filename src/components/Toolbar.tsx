import { selectCanRedo, selectCanUndo, useEditorStore } from '../editor/store.ts'
import { useDesignStore } from '../editor/designStore.ts'
import { useI18n } from '../editor/useI18n.ts'
import { DEVICES, deviceWidths, ZOOM_MAX, ZOOM_MIN, ZOOM_STEP } from '../editor/viewport.ts'
import { ToolButton, Divider } from './ToolButton'
import { ToolbarChrome, ToolbarPanels, ToolbarViewport } from './ToolbarGroups'
import { ClearIcon, DeleteIcon, DuplicateIcon, RedoIcon, UndoIcon } from './toolbarIcons'

/** The editor toolbar: history, edit actions, device and zoom, panels, and the
 *  display switches. Each group lives in ToolbarGroups and the icons in
 *  toolbarIcons. */
export function Toolbar() {
  const { t } = useI18n()
  const design = useDesignStore((s) => s.design)
  const undo = useEditorStore((s) => s.undo)
  const redo = useEditorStore((s) => s.redo)
  const canUndo = useEditorStore(selectCanUndo)
  const canRedo = useEditorStore(selectCanRedo)
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected)
  const deleteSelected = useEditorStore((s) => s.deleteSelected)
  const clearPage = useEditorStore((s) => s.clearPage)
  const selectedId = useEditorStore((s) => s.selectedId)
  const page = useEditorStore((state) =>
    state.project.pages.find((p) => p.id === state.activePageId),
  )
  const device = useEditorStore((s) => s.device)
  const setDevice = useEditorStore((s) => s.setDevice)
  const zoom = useEditorStore((s) => s.zoom)
  const setZoom = useEditorStore((s) => s.setZoom)
  const panels = useEditorStore((s) => s.panels)
  const togglePanel = useEditorStore((s) => s.togglePanel)
  const gridOverlay = useEditorStore((s) => s.gridOverlay)
  const toggleGridOverlay = useEditorStore((s) => s.toggleGridOverlay)
  const timelineOpen = useEditorStore((s) => s.timelineOpen)
  const toggleTimeline = useEditorStore((s) => s.toggleTimeline)
  const workspace = useEditorStore((s) => s.workspace)
  const setWorkspace = useEditorStore((s) => s.setWorkspace)
  const theme = useEditorStore((s) => s.theme)
  const setTheme = useEditorStore((s) => s.setTheme)
  const locale = useEditorStore((s) => s.locale)
  const setLocale = useEditorStore((s) => s.setLocale)
  const preview = workspace === 'preview'

  const canDelete = Boolean(selectedId && page && selectedId !== page.root.id)
  const canClear = Boolean(page && page.root.children.length > 0)
  const deviceIndex = DEVICES.indexOf(device)

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-neutral-200 bg-white px-2 py-1 dark:border-neutral-800 dark:bg-neutral-900">
      <ToolButton title={t('header.undo')} onClick={undo} disabled={!canUndo}>
        <UndoIcon />
      </ToolButton>
      <ToolButton title={t('header.redo')} onClick={redo} disabled={!canRedo}>
        <RedoIcon />
      </ToolButton>
      <Divider />
      <ToolButton
        title={t('tools.duplicate')}
        onClick={() => duplicateSelected()}
        disabled={!canDelete}
      >
        <DuplicateIcon />
      </ToolButton>
      <ToolButton title={t('tools.delete')} onClick={() => deleteSelected()} disabled={!canDelete}>
        <DeleteIcon />
      </ToolButton>
      <ToolButton title={t('tools.clear')} onClick={() => clearPage()} disabled={!canClear}>
        <ClearIcon />
      </ToolButton>
      <Divider />
      <ToolbarViewport
        zoom={zoom}
        zoomStep={ZOOM_STEP}
        zoomMin={ZOOM_MIN}
        zoomMax={ZOOM_MAX}
        deviceIndex={deviceIndex}
        deviceCount={DEVICES.length}
        deviceWidth={`${t(`device.${device}`)} · ${deviceWidths(design)[device]}px`}
        onDevice={setDevice}
        onZoom={setZoom}
        labels={{
          prevDevice: t(`device.${DEVICES[Math.max(0, deviceIndex - 1)]}`),
          nextDevice: t(`device.${DEVICES[Math.min(DEVICES.length - 1, deviceIndex + 1)]}`),
          zoomIn: t('zoom.in'),
          zoomOut: t('zoom.out'),
          zoomReset: t('zoom.reset'),
          zoomValue: `${Math.round(zoom * 100)}%`,
        }}
      />
      <Divider />
      <ToolbarPanels
        gridOverlay={gridOverlay}
        timelineOpen={timelineOpen}
        panels={panels}
        onToggleGrid={toggleGridOverlay}
        onToggleTimeline={toggleTimeline}
        onTogglePanel={togglePanel}
        labels={{
          grid: t('menu.gridOverlay'),
          timeline: t('tl.open'),
          panelLeft: t('menu.panelLeft'),
          panelRight: t('menu.panelRight'),
        }}
      />
      <ToolbarChrome
        preview={preview}
        onTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        onLocale={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
        onToggleWorkspace={() => setWorkspace(preview ? 'compose' : 'preview')}
        labels={{
          theme: theme === 'dark' ? t('header.theme.light') : t('header.theme.dark'),
          locale: locale === 'ar' ? 'English' : 'العربية',
          workspace: preview ? t('menu.compose') : t('menu.preview'),
        }}
      />
    </div>
  )
}
