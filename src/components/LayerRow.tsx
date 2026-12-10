import { useDraggable, useDroppable } from '@dnd-kit/core'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { outlineDragId } from '../editor/dnd.ts'
import { useI18n } from '../editor/useI18n.ts'
import type { DropIntent } from '../editor/tree.ts'
import type { Node } from '../editor/types.ts'
import { typeBadge } from './layerBadge.ts'
import { rowView } from './layerRowView.ts'

/** The recursive half of a row: its children, each rendered as another row.
 *  Only visible children are shown, and only while the row is open. */
function LayerChildren({
  node,
  visibleIds,
  selectedId,
  multiIds,
  dropPreview,
  collapsed,
  searching,
  onSelect,
  onToggle,
  onContextMenu,
  depth,
}: {
  node: Node
  visibleIds: Set<string> | null
  selectedId: string | null
  multiIds: Set<string>
  dropPreview: DropIntent | null
  collapsed: Set<string>
  searching: boolean
  onSelect: (id: string, event: ReactMouseEvent) => void
  onToggle: (id: string) => void
  onContextMenu: (id: string, event: ReactMouseEvent) => void
  depth: number
}) {
  const children =
    visibleIds === null ? node.children : node.children.filter((child) => visibleIds.has(child.id))
  if (children.length === 0) return null
  return (
    <>
      {children.map((child) => (
        <LayerRow
          key={child.id}
          node={child}
          selectedId={selectedId}
          multiIds={multiIds}
          dropPreview={dropPreview}
          collapsed={collapsed}
          visibleIds={visibleIds}
          searching={searching}
          onSelect={onSelect}
          onToggle={onToggle}
          onContextMenu={onContextMenu}
          depth={depth + 1}
          disableDrag={false}
        />
      ))}
    </>
  )
}

/** One row of the layer tree: collapse toggle, badge, label and dnd handles. */
export function LayerRow({
  node,
  selectedId,
  multiIds,
  dropPreview,
  collapsed,
  visibleIds,
  searching,
  onSelect,
  onToggle,
  onContextMenu,
  depth,
  disableDrag,
}: {
  node: Node
  selectedId: string | null
  multiIds: Set<string>
  dropPreview: DropIntent | null
  collapsed: Set<string>
  visibleIds: Set<string> | null
  searching: boolean
  onSelect: (id: string, event: ReactMouseEvent) => void
  onToggle: (id: string) => void
  onContextMenu: (id: string, event: ReactMouseEvent) => void
  depth: number
  disableDrag: boolean
}) {
  const { t, locale } = useI18n()
  const view = rowView({
    node,
    selectedId,
    multiIds,
    collapsed,
    visibleIds,
    searching,
    labelOf: (item) => item.name || t(`block.${item.type}`),
  })
  const preview = dropPreview?.targetId === node.id ? dropPreview : null
  const badge = typeBadge(node.type)

  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({
    id: outlineDragId(node.id),
    data: { kind: 'node', id: node.id },
    disabled: disableDrag,
  })
  const { setNodeRef: setDropRef } = useDroppable({
    id: outlineDragId(node.id),
    data: { kind: 'node', id: node.id },
  })

  const setRef = (el: HTMLDivElement | null) => {
    setDragRef(el)
    setDropRef(el)
  }

  return (
    <div data-guide="layer-row">
      <div
        ref={setRef}
        className={view.rowClass}
        onContextMenu={(event) => onContextMenu(node.id, event)}
        style={{
          paddingInlineStart: `${0.25 + depth * 0.75}rem`,
          opacity: isDragging ? 0.45 : 1,
        }}
      >
        {preview?.placement === 'before' ? (
          <span className="pointer-events-none absolute inset-x-1 top-0 h-0.5 bg-blue-500" />
        ) : null}
        {preview?.placement === 'after' ? (
          <span className="pointer-events-none absolute inset-x-1 bottom-0 h-0.5 bg-blue-500" />
        ) : null}
        {preview?.placement === 'inside' ? (
          <span className="pointer-events-none absolute inset-0 rounded-md ring-2 ring-inset ring-blue-500" />
        ) : null}
        {view.hasChildren ? (
          <button
            type="button"
            className="flex h-5 w-5 shrink-0 items-center justify-center text-neutral-400"
            onClick={(event) => {
              event.stopPropagation()
              onToggle(node.id)
            }}
            aria-label={view.isCollapsed ? t('outline.expand') : t('outline.collapse')}
          >
            {view.open ? '−' : '+'}
          </button>
        ) : (
          <span className="inline-block h-5 w-5 shrink-0" />
        )}
        <button
          type="button"
          onClick={(event) => onSelect(node.id, event)}
          className={`flex min-w-0 flex-1 cursor-grab items-center gap-1 py-1 text-xs ${
            locale === 'ar' ? 'text-right' : 'text-left'
          }`}
          {...listeners}
          {...attributes}
        >
          <span
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-[9px] font-bold ${badge.className}`}
          >
            {badge.label}
          </span>
          <span className="min-w-0 flex-1 truncate font-medium">{view.label}</span>
          {node.componentId ? (
            <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[10px] text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              {t('comp.linked')}
            </span>
          ) : null}
          {view.hasChildren ? (
            <span className="shrink-0 rounded-full bg-neutral-100 px-1.5 text-[10px] text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
              {node.children.length}
            </span>
          ) : null}
        </button>
      </div>
      {view.hasChildren && view.open ? (
        <LayerChildren
          node={node}
          visibleIds={visibleIds}
          selectedId={selectedId}
          multiIds={multiIds}
          dropPreview={dropPreview}
          collapsed={collapsed}
          searching={searching}
          onSelect={onSelect}
          onToggle={onToggle}
          onContextMenu={onContextMenu}
          depth={depth}
        />
      ) : null}
    </div>
  )
}
