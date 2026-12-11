import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useCallback, useState, type ReactNode } from 'react'
import { isContainerType } from '../editor/createNode.ts'
import { translate } from '../editor/i18n.ts'
import {
  CANVAS_DROPPABLE_ID,
  editorCollision,
  getCanvasIframe,
  getDragData,
  getMeasureClient,
  outlineTargetId,
  pointerFromDelta,
} from '../editor/dnd.ts'
import { createCanvasDrop } from '../editor/canvasDrop.ts'
import { clientToIframePoint, placementFromPoint } from '../editor/drop.ts'
import { getActivePage, useEditorStore } from '../editor/store.ts'
import { canDrop, findNode, type DropIntent } from '../editor/tree.ts'

/** The canvas drop resolver, created once: the client is read at ask time (it
 *  appears when the canvas mounts), and every published intent goes straight
 *  to the store, which drives the drop indicator. */
let canvasDrop: ReturnType<typeof createCanvasDrop> | null = null

function dropResolver() {
  if (!canvasDrop) {
    canvasDrop = createCanvasDrop(
      {
        hitTest: (x: number, y: number) => {
          const client = getMeasureClient()
          return client ? client.hitTest(x, y) : Promise.resolve(null)
        },
      },
      (intent) => useEditorStore.getState().setDropPreview(intent),
    )
  }
  return canvasDrop
}

function resolvePreview(event: DragMoveEvent | DragEndEvent): DropIntent | null {
  const state = useEditorStore.getState()
  const page = getActivePage(state.project, state.activePageId)
  if (!page || !event.active) return null
  const drag = getDragData(event.active)
  if (!drag) return null
  const draggedId = drag.kind === 'node' ? drag.id : null
  const pointer = event.activatorEvent ? pointerFromDelta(event.activatorEvent, event.delta) : null
  const overId = event.over ? String(event.over.id) : null

  if (overId === CANVAS_DROPPABLE_ID) {
    const iframe = getCanvasIframe()
    const client = getMeasureClient()
    if (!pointer || !iframe || !client) {
      const fallback: DropIntent = {
        targetId: page.root.id,
        placement: 'inside',
        axis: 'vertical',
        rtl: true,
      }
      return canDrop(page.root, fallback, draggedId) ? fallback : null
    }
    // the canvas document is sandboxed: the answer arrives over the bridge, so
    // the resolver publishes it for the indicator and remembers it for the drop
    const point = clientToIframePoint(iframe, pointer.x, pointer.y)
    dropResolver().ask(point.x, point.y, page.root.id)
    // a drop whose reply has not landed yet keeps the old root fallback
    const fallback: DropIntent = {
      targetId: page.root.id,
      placement: 'inside',
      axis: 'vertical',
      rtl: true,
    }
    const intent = dropResolver().take() ?? fallback
    return canDrop(page.root, intent, draggedId) ? intent : null
  }

  const targetId = outlineTargetId(event.over)
  if (!targetId || !pointer) return null
  const rect = event.over?.rect
  if (!rect) return null
  const target = findNode(page.root, targetId)
  if (!target) return null
  const intent: DropIntent = {
    targetId,
    placement:
      targetId === page.root.id
        ? 'inside'
        : placementFromPoint(
            rect,
            pointer.x,
            pointer.y,
            isContainerType(target.type),
            'vertical',
            true,
          ),
    axis: 'vertical',
    rtl: true,
  }
  return canDrop(page.root, intent, draggedId) ? intent : null
}

export function EditorDnd({ children }: { children: ReactNode }) {
  const setDropPreview = useEditorStore((s) => s.setDropPreview)
  const dropBlock = useEditorStore((s) => s.dropBlock)
  const moveNodes = useEditorStore((s) => s.moveNodes)
  const [overlayLabel, setOverlayLabel] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const onDragStart = useCallback((event: DragStartEvent) => {
    dropResolver().begin()
    const drag = getDragData(event.active)
    if (!drag) {
      setOverlayLabel(null)
      return
    }
    const locale = useEditorStore.getState().locale
    if (drag.kind === 'block') {
      setOverlayLabel(translate(locale, `block.${drag.type}`))
      return
    }
    const state = useEditorStore.getState()
    const page = getActivePage(state.project, state.activePageId)
    const node = page ? findNode(page.root, drag.id) : null
    const multiCount = state.multiIds.includes(drag.id) ? state.multiIds.length : 1
    const label = node?.name || translate(locale, `block.${node?.type ?? 'text'}`)
    setOverlayLabel(multiCount > 1 ? `${label} +${multiCount - 1}` : label)
  }, [])

  const onDragMove = useCallback(
    (event: DragMoveEvent) => {
      setDropPreview(resolvePreview(event))
    },
    [setDropPreview],
  )

  const clearDrag = useCallback(() => {
    dropResolver().end()
    setDropPreview(null)
    setOverlayLabel(null)
  }, [setDropPreview])

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      const drag = getDragData(event.active)
      const intent = resolvePreview(event)
      dropResolver().end()
      setDropPreview(null)
      setOverlayLabel(null)
      if (!drag) return
      if (!intent) {
        const { locale, multiIds } = useEditorStore.getState()
        const many = drag.kind === 'node' && multiIds.includes(drag.id) && multiIds.length > 1
        useEditorStore.setState({
          lastInsertError: translate(
            locale,
            many ? 'error.dropRejectedMany' : 'error.dropRejected',
          ),
        })
        return
      }
      if (drag.kind === 'block') {
        dropBlock(drag.type, intent)
        return
      }
      const { multiIds } = useEditorStore.getState()
      const ids = multiIds.includes(drag.id) && multiIds.length > 1 ? multiIds : [drag.id]
      moveNodes(ids, intent)
    },
    [dropBlock, moveNodes, setDropPreview],
  )

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={editorCollision}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={clearDrag}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {overlayLabel ? (
          <div className="rounded-md border border-blue-400 bg-white px-3 py-2 text-xs font-medium text-neutral-700 shadow-md dark:border-blue-500 dark:bg-neutral-800 dark:text-neutral-100">
            {overlayLabel}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
