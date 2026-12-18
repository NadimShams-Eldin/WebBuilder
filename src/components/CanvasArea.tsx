import { useDroppable } from '@dnd-kit/core'
import { CANVAS_DROPPABLE_ID } from '../editor/dnd.ts'
import { useEditorStore } from '../editor/store.ts'
import { Canvas } from './Canvas'

export function CanvasArea() {
  const { setNodeRef } = useDroppable({ id: CANVAS_DROPPABLE_ID })
  const preview = useEditorStore((s) => s.workspace === 'preview')

  return (
    <main className="flex min-h-0 min-w-0 flex-1 overflow-auto bg-neutral-100 p-8 dark:bg-neutral-950">
      {/* w-max + mx-auto centers the device while it fits, and lets it scroll
          from its inline start when it does not — justify-center would push
          the overflow past both edges and make it unreachable. */}
      <div ref={setNodeRef} className={preview ? 'mx-auto h-full w-max' : 'mx-auto w-max'}>
        <Canvas />
      </div>
    </main>
  )
}
