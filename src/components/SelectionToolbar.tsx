import { floatingMenuPosition } from '../editor/canvasGuides.ts'
import { useEditorStore } from '../editor/store.ts'
import type { Node } from '../editor/types.ts'
import { useI18n } from '../editor/useI18n.ts'
import { Icon, ToolbarIconButton } from './ToolbarIconButton.tsx'
import { WrapTypeMenu } from './WrapTypeMenu.tsx'

type GuideRect = { top: number; left: number; width: number; height: number }

export function SelectionToolbar({
  node,
  rect,
  frameWidth,
  rtl,
  size,
}: {
  node: Node
  rect: GuideRect
  frameWidth: number
  rtl: boolean
  size?: string
}) {
  const { t } = useI18n()
  const duplicateSelected = useEditorStore((s) => s.duplicateSelected)
  const deleteSelected = useEditorStore((s) => s.deleteSelected)
  const copySelectedStyle = useEditorStore((s) => s.copySelectedStyle)
  const pasteStyleToSelected = useEditorStore((s) => s.pasteStyleToSelected)
  const styleClipboard = useEditorStore((s) => s.styleClipboard)
  const createComponentFromSelected = useEditorStore((s) => s.createComponentFromSelected)
  const detachSelectedComponent = useEditorStore((s) => s.detachSelectedComponent)
  const setRightTab = useEditorStore((s) => s.setRightTab)
  const position = floatingMenuPosition(rect, frameWidth, rtl)

  const onStyle = () => {
    if (styleClipboard) pasteStyleToSelected()
    else copySelectedStyle()
  }

  return (
    <div
      className="pointer-events-auto absolute z-10 flex items-center gap-0.5 rounded-md border border-neutral-200 bg-white p-0.5 text-xs shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
      data-guide="menu"
      style={{ top: position.top, left: position.left }}
    >
      <span className="max-w-28 truncate px-1.5 text-[10px] font-medium text-neutral-700 dark:text-neutral-200">
        {node.name}
      </span>
      {size ? (
        <span className="px-1 text-[10px] text-neutral-500 dark:text-neutral-400">{size}</span>
      ) : null}
      <span className="mx-0.5 h-4 w-px bg-neutral-200 dark:bg-neutral-700" />

      <ToolbarIconButton
        label={t('guide.duplicate')}
        title={`${t('guide.duplicate')} (Ctrl+D)`}
        onClick={() => duplicateSelected()}
      >
        <Icon>
          <rect x="5" y="2.5" width="8" height="8" rx="1.5" />
          <path d="M11 12.5H4.5A1.5 1.5 0 0 1 3 11V4.5" />
        </Icon>
      </ToolbarIconButton>

      <WrapTypeMenu rtl={rtl} />

      <ToolbarIconButton
        label={styleClipboard ? t('action.pasteStyle') : t('action.copyStyle')}
        onClick={onStyle}
      >
        <Icon>
          {styleClipboard ? (
            <>
              <rect x="4" y="2.5" width="8" height="11" rx="1.5" />
              <path d="M6.5 5.5h3M6.5 8h3M6.5 10.5h2" />
            </>
          ) : (
            <path d="M5 3.5h6v3H5zM7.5 6.5v3.5M6 11.5h3v2H6z" />
          )}
        </Icon>
      </ToolbarIconButton>

      {node.componentId ? (
        <ToolbarIconButton
          label={t('action.detachComponent')}
          onClick={() => detachSelectedComponent()}
        >
          <Icon>
            <path d="M4 8h8M6 5.5 3.5 8 6 10.5M10 5.5 12.5 8 10 10.5" />
          </Icon>
        </ToolbarIconButton>
      ) : (
        <ToolbarIconButton
          label={t('action.saveComponent')}
          onClick={() => {
            const name = window.prompt(t('comp.promptName'))
            if (name === null) return
            if (createComponentFromSelected(name)) setRightTab('components')
          }}
        >
          <Icon>
            <rect x="3" y="3" width="10" height="10" rx="1.5" />
            <path d="M6 8h4M8 6v4" />
          </Icon>
        </ToolbarIconButton>
      )}

      <span className="mx-0.5 h-4 w-px bg-neutral-200 dark:bg-neutral-700" />

      <ToolbarIconButton label={t('guide.delete')} danger onClick={() => deleteSelected()}>
        <Icon>
          <path d="M3.5 4.5h9M6 4.5V3h4v1.5M5 4.5l.6 8.5h4.8l.6-8.5" />
        </Icon>
      </ToolbarIconButton>
      <span className="px-1 text-[10px] text-neutral-500 dark:text-neutral-400">{node.type}</span>
    </div>
  )
}
