import { useDraggable, useDroppable } from '@dnd-kit/core'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { outlineDragId } from '../editor/dnd.ts'
import { useI18n } from '../editor/useI18n.ts'
import type { DropIntent } from '../editor/tree.ts'
import type { Node } from '../editor/types.ts'
import { typeBadge } from './layerBadge.ts'
import { RowFace, type RowDnd } from './LayerRowFace.tsx'
import { rowView, type RowView } from './layerRowView.ts'

/** What a row of the tree needs to render, recurse, and respond. */
export type LayerRowProps = {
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
}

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
  labelOf,
}: LayerRowProps & { labelOf?: (node: Node) => string }) {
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
          labelOf={labelOf}
        />
      ))}
    </>
  )
}

/** One row of the layer tree: collapse toggle, badge, label and dnd handles.
 *  The face's markup lives in RowFace, so this function keeps only the wiring
 *  (the derived view, the dnd hooks, the translated labels, and the children). */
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
  labelOf,
}: LayerRowProps & { disableDrag: boolean; labelOf?: (node: Node) => string }) {
  const { t, locale } = useI18n()
  const view: RowView = rowView({
    node,
    selectedId,
    multiIds,
    collapsed,
    visibleIds,
    searching,
    labelOf: labelOf ?? ((item) => item.name || t(`block.${item.type}`)),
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

  const dnd: RowDnd = {
    setRef: (el: HTMLDivElement | null) => {
      setDragRef(el)
      setDropRef(el)
    },
    isDragging,
    listeners,
    attributes,
  }

  return (
    <div data-guide="layer-row">
      <RowFace
        node={node}
        view={view}
        badge={badge}
        locale={locale}
        depth={depth}
        preview={preview}
        toggleLabel={view.isCollapsed ? t('outline.expand') : t('outline.collapse')}
        linkedLabel={t('comp.linked')}
        dnd={dnd}
        onSelect={onSelect}
        onToggle={onToggle}
        onContextMenu={onContextMenu}
      />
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
          labelOf={labelOf}
        />
      ) : null}
    </div>
  )
}
