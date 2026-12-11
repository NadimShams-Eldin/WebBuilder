import { intentFromHit } from './drop.ts'
import type { CanvasHit } from './measureBridge.ts'
import type { DropIntent } from './tree.ts'

/** The part of the measure bridge this module uses (structural, so the tests
 *  pass a stand-in without the real postMessage client). */
type HitTester = { hitTest: (x: number, y: number) => Promise<CanvasHit | null> }

/** The canvas drop resolver: because the canvas document is sandboxed without
 *  allow-same-origin, the parent cannot hit-test its DOM, so every ask is a
 *  postMessage round trip. This keeps one ask in flight at a time, publishes
 *  each resolved intent for the drop indicator, and remembers the latest one
 *  for the drop itself. A drag that ends before a reply lands falls back to
 *  the root (the behavior the sandbox forced before the bridge existed). */
export function createCanvasDrop(client: HitTester, onPreview: (intent: DropIntent) => void) {
  let active = false
  let inFlight = false
  let latest: DropIntent | null = null

  return {
    /** A new drag starts: forget the previous drop's intent. */
    begin() {
      active = true
      latest = null
    },

    /** Asks which node sits under a point (canvas coordinates). */
    ask(x: number, y: number, rootId: string) {
      if (!active || inFlight) return
      inFlight = true
      void client.hitTest(x, y).then((hit) => {
        inFlight = false
        if (!active) return
        latest = intentFromHit(hit, x, y, rootId)
        onPreview(latest)
      })
    },

    /** The intent the drop should apply, or null when none has arrived. */
    take(): DropIntent | null {
      return latest
    },

    /** The drag is over: late replies must not move the indicator. */
    end() {
      active = false
      latest = null
    },
  }
}
