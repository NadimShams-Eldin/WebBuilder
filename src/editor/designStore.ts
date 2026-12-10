import { create } from 'zustand'
import { defaultDesign, type Design, type DesignKind } from './designTokens.ts'
import { sanitizeDesign } from './projectJson.ts'
import { sanitizeCssValue, sanitizeId } from './sanitize.ts'
import { useEditorStore } from './store.ts'
import { updateNodeInProject } from './tree.ts'
import type { Node, Project } from './types.ts'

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

/** Every node of every page, depth first. */
function eachNode(project: Project, visit: (node: Node) => void): void {
  const stack: Node[] = project.pages.map((page) => page.root)
  while (stack.length) {
    const node = stack.pop()
    if (!node) continue
    visit(node)
    stack.push(...node.children)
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
    const design = get().design
    const safeName = sanitizeId(name)
    const safeValue = safeName ? sanitizeCssValue(safeName, value) : null
    if (!safeName || safeValue === null) return
    const nextDesign: Design = {
      ...design,
      [kind]: { ...stepMap(design)[kind], [safeName]: safeValue },
    }
    const ref = `${kind}-${safeName}`

    const project = useEditorStore.getState().project
    let nextProject: Project | null = project
    if (project) {
      for (const page of project.pages) {
        const tagged: Array<{ node: Node; prop: string }> = []
        eachNode(project, (node) => {
          const prop = Object.entries(node.tokens ?? {}).find(
            ([, tokenRef]) => tokenRef === ref,
          )?.[0]
          if (prop) tagged.push({ node, prop })
        })
        for (const { node, prop } of tagged) {
          if (!nextProject) continue
          nextProject = updateNodeInProject(
            nextProject,
            node.id,
            { style: { ...node.style, [prop]: safeValue } },
            page.id,
          )
        }
      }
    }
    const finalProject = nextProject ? { ...nextProject, design: nextDesign } : null
    set({ design: nextDesign })
    if (finalProject) useEditorStore.getState().persistDesignProject(finalProject)
  },

  addShade: (name: string, value: string) => {
    const design = get().design
    const safeName = sanitizeId(name)
    const safeValue = safeName ? sanitizeCssValue(safeName, value) : null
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
