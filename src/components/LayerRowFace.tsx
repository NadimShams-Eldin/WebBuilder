import type { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core'
import type { MouseEvent as ReactMouseEvent } from 'react'
import type { DropIntent } from '../editor/tree.ts'
import type { Node } from '../editor/types.ts'
import type { RowView } from './layerRowView.ts'

/** What the dnd wiring hands a row's face. */
export type RowDnd = {
  setRef: (el: HTMLDivElement | null) => void
  isDragging: boolean
  listeners: DraggableSyntheticListeners | undefined
  attributes: DraggableAttributes
}

/** The row's face: the drop preview, the collapse toggle, the badge, the label,
 *  its extra chips, and the dnd handles. Split out of LayerRow so the row's
 *  component keeps its wiring (view, dnd hooks, children) and this file owns
 *  its markup. */
export function RowFace({
  node,
  view,
  badge,
  locale,
  depth,
  preview,
  toggleLabel,
  linkedLabel,
  dnd,
  onSelect,
  onToggle,
  onContextMenu,
}: {
  node: Node
  view: RowView
  badge: { label: string; className: string }
  locale: string
  depth: number
  preview: DropIntent | null
  toggleLabel: string
  linkedLabel: string
  dnd: RowDnd
  onSelect: (id: string, event: ReactMouseEvent) => void
  onToggle: (id: string) => void
  onContextMenu: (id: string, event: ReactMouseEvent) => void
}) {
  const { setRef, isDragging, listeners, attributes } = dnd
  return (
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
          className="flex h-5 w-5 shrink-0 items-center justify-center text-neutral-500 dark:text-neutral-400"
          onClick={(event) => {
            event.stopPropagation()
            onToggle(node.id)
          }}
          aria-label={toggleLabel}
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
            {linkedLabel}
          </span>
        ) : null}
        {view.hasChildren ? (
          <span className="shrink-0 rounded-full bg-neutral-100 px-1.5 text-[10px] text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
            {node.children.length}
          </span>
        ) : null}
      </button>
    </div>
  )
}
