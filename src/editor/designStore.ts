import { create } from 'zustand'
import { defaultDesign, attachTokens as attachTokensOrig, resolveTokenValue, tokenForValue } from './designTokens.ts'
import type { Node } from './types.ts'
import { useEditorStore } from './store.ts'
import { createNode } from './createNode.ts'
export { attachTokens as attachTokens } from './designTokens.ts'

type DesignStoreState = {
  design: Design
}

type DesignStoreActions = {
  setDesign: (design: Design) => void
  editStep: (kind: string, name: string, value: string) => void
  addColor: (name: string, shades: Record<string, string>) => void
  registerFontAsset: (family: string, assetId: string) => void
}

export const useDesignStore = create<DesignStoreState & DesignStoreActions>((set, get) => ({
  design: defaultDesign(),

  setDesign: (design: Design) => set({ design }),

  editStep: (kind: string, name: string, value: string) => {
    const design = get().design
    // Update the design's scale step
    const updatedDesign = {
      ...design,
      [kind]: {
        ...design[kind],
        [name]: value,
      },
    }
    set({ design: updatedDesign })

    // Propagate the change to all nodes in the project that carry the token signal
    const project = useEditorStore.getState().project
    if (!project) return

    // Build a set of token references we're editing, e.g. 'space-4'
    const editedTokenRef = `${kind}-${name}`

    // Walk the node tree and update styles for nodes with matching token signal
    function walkNodes(nodes: Node[]): void {
      for (const node of nodes) {
        const tokens = node.tokens ?? {}
        // Check if any of this node's token values match the edited reference
        const matchedProp = Object.entries(tokens).find(
          ([, tokenRef]) => tokenRef === editedTokenRef
        )?.[0] // the property key (e.g. 'padding')

        if (matchedProp) {
          ;(node.style as Record<string, string>)[matchedProp] = value
        }
        // Recurse into children
        walkNodes(node.children ?? [])
      }
    }

    // Find all pages' root nodes and walk
    for (const page of project.pages) {
      walkNodes([page.root].flat())
    }
  },

  addColor: (name: string, shades: Record<string, string>) => {
    const design = get().design
    set({
      design: {
        ...design,
        color: {
          ...design.color,
          [name]: Object.entries(shades)
            .reduce((acc, [key, val]) => ({ ...acc, [key]: val }), {}),
        },
      },
    })
  },

  registerFontAsset: (family: string, assetId: string) => {
    const design = get().design
    set({
      design: {
        ...design,
        font: {
          ...design.font,
          families: {
            ...design.font.families,
            [family]: [assetId],
          },
        },
      },
    })
  },
}))