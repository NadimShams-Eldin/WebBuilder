import { useDraggable, useDroppable } from '@dnd-kit/core'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { outlineDragId } from '../editor/dnd.ts'
import { useI18n } from '../editor/useI18n.ts'
import type { DropIntent } from '../editor/tree.ts'
import type { Node, NodeType } from '../editor/types.ts'
import { typeBadge } from './layerBadge.ts'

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
  const hasChildren = node.children.length > 0
  const childIds = node.children.map((child) => child.id)
  const filteredChildren =
    visibleIds === null ? childIds : childIds.filter((childId) => visibleIds.has(childId))
  const isCollapsed = collapsed.has(node.id)
  const open = searching ? filteredChildren.length > 0 : !isCollapsed
  const primary = selectedId === node.id
  const multi = !primary && multiIds.has(node.id)
  const label = node.name || t(`block.${node.type}`)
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

  const rowClass = primary
    ? 'relative flex items-center gap-1 rounded-md bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200'
    : multi
      ? 'relative flex items-center gap-1 rounded-md bg-blue-100/70 text-blue-800 dark:bg-blue-900/60 dark:text-blue-100'
      : 'relative flex items-center gap-1 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-800'

  return (
    <div data-guide="layer-row">
      <div
        ref={setRef}
        className={rowClass}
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
        {hasChildren ? (
          <button
            type="button"
            className="flex h-5 w-5 shrink-0 items-center justify-center text-neutral-400"
            onClick={(event) => {
              event.stopPropagation()
              onToggle(node.id)
            }}
            aria-label={isCollapsed ? t('outline.expand') : t('outline.collapse')}
          >
            {open ? '−' : '+'}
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
          <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
          {node.componentId ? (
            <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[10px] text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              {t('comp.linked')}
            </span>
          ) : null}
          {hasChildren ? (
            <span className="shrink-0 rounded-full bg-neutral-100 px-1.5 text-[10px] text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
              {node.children.length}
            </span>
          ) : null}
        </button>
      </div>
      {hasChildren && open
        ? node.children
            .filter((child) => visibleIds === null || visibleIds.has(child.id))
            .map((child) => (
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
            ))
        : null}
    </div>
  )
}

export type { NodeType }
