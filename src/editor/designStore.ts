import { create } from 'zustand'
import { defaultDesign, type Design, type DesignKind } from './designTokens.ts'
import { sanitizeDesign } from './projectJson.ts'
import { sanitizeDesignStep, sanitizeId } from './sanitize.ts'
import { useEditorStore } from './store.ts'
import { updateNodeInProject } from './tree.ts'
import type { Node, NodeStyle, Project } from './types.ts'

type DesignStoreState = {
  design: Design
}

type DesignStoreActions = {
  setDesign: (design: Design) => void
  /** Edits one step of a value kind. The font kind is excluded: its steps are
   *  family STACKS (arrays), not single values — font families are edited
   *  through setDesign, which the design manager uses. */
  editStep: (kind: Exclude<DesignKind, 'font'>, name: string, value: string) => void
  addShade: (name: string, value: string) => void
  registerFontAsset: (family: string, assetId: string) => void
}

/** The step maps per kind; the font kind keeps its families under font.families. */
function stepMap(design: Design): Record<Exclude<DesignKind, 'font'>, Record<string, string>> {
  return {
    color: design.color,
    space: design.space,
    size: design.size,
    radius: design.radius,
    text: design.text,
    shadow: design.shadow,
    screen: design.screen,
  }
}

/** Writes the design into the live project through the editor store's save
 *  path so it persists, exports and shares with the project. */
function persistDesign(design: Design): void {
  const state = useEditorStore.getState()
  if (state.project) state.persistDesignProject({ ...state.project, design })
}

/** Every node of every page, depth first, with the page it lives on. */
function eachNodeWithPage(project: Project, visit: (node: Node, pageId: string) => void): void {
  for (const page of project.pages) {
    const stack: Node[] = [page.root]
    while (stack.length) {
      const node = stack.pop()
      if (!node) continue
      visit(node, page.id)
      stack.push(...node.children)
    }
  }
}

export const useDesignStore = create<DesignStoreState & DesignStoreActions>((set, get) => ({
  design: defaultDesign(),

  setDesign: (design: Design) => {
    const safe = sanitizeDesign(design)
    set({ design: safe })
    persistDesign(safe)
  },

  editStep: (kind: Exclude<DesignKind, 'font'>, name: string, value: string) => {
    const project = useEditorStore.getState().project
    // The design always follows the live project: after a replacement (import,
    // demo load, undo/redo) the store may still hold the previous project's
    // scale, and editing that would write the stale design back.
    const design = project?.design ?? get().design
    const safeName = sanitizeId(name)
    const safeValue = safeName ? sanitizeDesignStep(kind, safeName, value) : null
    if (!safeName || safeValue === null) return
    const nextDesign: Design = {
      ...design,
      [kind]: { ...stepMap(design)[kind], [safeName]: safeValue },
    }
    const ref = `${kind}-${safeName}`

    let nextProject: Project | null = project
    if (project) {
      // One pass over every page, and every tagged prop per node: the page
      // loop this replaces re-targeted every node id at the iterated page, and
      // the null return from a node that lived elsewhere poisoned the
      // accumulator — dropping the whole edit on any multi-page project.
      const targets: Array<{ id: string; pageId: string; style: NodeStyle }> = []
      eachNodeWithPage(project, (node, pageId) => {
        const props = Object.entries(node.tokens ?? {})
          .filter(([, tokenRef]) => tokenRef === ref)
          .map(([prop]) => prop)
        if (props.length === 0) return
        const style: NodeStyle = { ...node.style }
        for (const prop of props) style[prop] = safeValue
        targets.push({ id: node.id, pageId, style })
      })
      for (const target of targets) {
        if (!nextProject) break
        const updated = updateNodeInProject(
          nextProject,
          target.id,
          { style: target.style },
          target.pageId,
        )
        if (updated) nextProject = updated
      }
    }
    const finalProject = nextProject ? { ...nextProject, design: nextDesign } : null
    set({ design: nextDesign })
    if (finalProject) useEditorStore.getState().persistDesignProject(finalProject)
  },

  addShade: (name: string, value: string) => {
    const project = useEditorStore.getState().project
    const design = project?.design ?? get().design
    const safeName = sanitizeId(name)
    const safeValue = safeName ? sanitizeDesignStep('color', safeName, value) : null
    if (!safeName || safeValue === null) return
    const nextDesign: Design = { ...design, color: { ...design.color, [safeName]: safeValue } }
    set({ design: nextDesign })
    persistDesign(nextDesign)
  },

  registerFontAsset: (family: string, assetId: string) => {
    const design = get().design
    const safeFamily = sanitizeId(family)
    const safeAssetId = sanitizeId(assetId)
    if (!safeFamily || !safeAssetId) return
    const nextDesign: Design = {
      ...design,
      fontAssets: { ...design.fontAssets, [safeFamily]: safeAssetId },
    }
    set({ design: nextDesign })
    persistDesign(nextDesign)
  },
}))

/** Re-seeds the design store from a project that just replaced the previous
 *  one (import, demo load, undo/redo): every reader and every action must see
 *  the new project's design, never the previous one. Called from the store
 *  actions that swap the project — a module-level subscription would run
 *  during designStore's evaluation, while its useEditorStore import is still
 *  uninitialized (the two modules import each other). */
export function syncDesignFromProject(project: Project | null): void {
  useDesignStore.setState({ design: project?.design ?? defaultDesign() })
}
