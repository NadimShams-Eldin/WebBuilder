import { useEffect, useMemo, useState, useCallback } from 'react'
import { useEditorStore } from '../editor/store.ts'
import { useI18n } from '../editor/useI18n.ts'
import {
  duplicateOrdinals,
  flattenVisible,
  matchingIdsWithAncestors,
  rangeSelection,
} from '../editor/outlineSelection.ts'
import { getAncestorIds, type DropIntent } from '../editor/tree.ts'
import type { Node } from '../editor/types.ts'
import { LayerRow } from './LayerRow'
import { matchesQuery } from './layerBadge.ts'
import { ContextMenu } from './ContextMenu'
import { useNodeContextMenu } from './useNodeContextMenu'

type LayerTreeProps = {
  root: Node
  selectedId: string | null
  dropPreview: DropIntent | null
  onSelect: (id: string) => void
}

/** Search, collapse and multi-select state for the layer tree. */
function useOutlineState(root: Node, selectedId: string | null, label: (node: Node) => string) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [query, setQuery] = useState('')
  const [multi, setMulti] = useState<Set<string>>(() => new Set())
  const searching = query.trim() !== ''

  const visibleCollapsed = useMemo(() => {
    const next = new Set(collapsed)
    if (!selectedId) return next
    for (const id of getAncestorIds(root, selectedId)) next.delete(id)
    return next
  }, [collapsed, root, selectedId])

  const visibleIds = useMemo(() => {
    if (!searching) return null
    return matchingIdsWithAncestors(root, (node) => matchesQuery(node, label(node), query))
  }, [searching, query, root, label])

  const open = (node: Node) => {
    if (searching) {
      const childIds = node.children.map((child) => child.id)
      return childIds.some((id) => visibleIds?.has(id))
    }
    return !visibleCollapsed.has(node.id)
  }

  const flat = flattenVisible(root, open, visibleIds)
  const effective = useMemo(() => {
    const ids = new Set(multi)
    if (selectedId) ids.add(selectedId)
    return ids
  }, [multi, selectedId])

  const onToggle = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return {
    query,
    setQuery,
    searching,
    visibleCollapsed,
    visibleIds,
    flat,
    effective,
    multi,
    setMulti,
    onToggle,
  }
}

/** The searchable outline of the page tree, with multi-select and bulk actions. */
export function LayerTree({ root, selectedId, dropPreview, onSelect }: LayerTreeProps) {
  const { t } = useI18n()
  const deleteNodes = useEditorStore((s) => s.deleteNodes)
  const duplicateNodes = useEditorStore((s) => s.duplicateNodes)
  const setMultiIds = useEditorStore((s) => s.setMultiIds)
  const { menu, openMenu, closeMenu } = useNodeContextMenu()

  const duplicateOrdinalsMap = useMemo(() => duplicateOrdinals(root), [root])
  const rowLabel = useCallback(
    (node: Node) => {
      const base = node.name || t(`block.${node.type}`)
      const ordinal = duplicateOrdinalsMap.get(node.id)
      return ordinal ? `${base} ${ordinal}` : base
    },
    [duplicateOrdinalsMap, t],
  )

  const outline = useOutlineState(root, selectedId, rowLabel)
  const {
    query,
    setQuery,
    searching,
    visibleCollapsed,
    visibleIds,
    flat,
    effective,
    multi,
    setMulti,
    onToggle,
  } = outline

  const handleSelect = (id: string, event: React.MouseEvent) => {
    if ((event.ctrlKey || event.metaKey) && selectedId) {
      if (id === selectedId) return
      setMulti((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      })
      return
    }
    if (event.shiftKey && selectedId && selectedId !== id) {
      const range = rangeSelection(flat, selectedId, id)
      if (range.length > 0) {
        setMulti(new Set(range.filter((rangeId) => rangeId !== selectedId)))
        return
      }
    }
    setMulti(new Set())
    onSelect(id)
  }

  const handleContextMenu = (id: string, event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setMulti(new Set())
    openMenu(id, event.clientX, event.clientY)
  }

  const selection = [...effective]
  const isBulk = selection.length > 1
  useEffect(() => {
    setMultiIds([...effective])
  }, [effective, setMultiIds])

  const runBulk = (action: 'duplicate' | 'delete') => {
    const ok = action === 'duplicate' ? duplicateNodes(selection) : deleteNodes(selection)
    if (ok) setMulti(new Set())
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        type="search"
        value={query}
        placeholder={t('outline.search')}
        onChange={(event) => setQuery(event.target.value)}
        className="w-full rounded-md border border-neutral-200 bg-white px-2 py-1.5 text-xs text-neutral-800 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
      />

      {isBulk ? (
        <div className="flex items-center justify-between rounded-md bg-blue-50 px-2 py-1.5 dark:bg-blue-950">
          <span className="text-[11px] text-blue-700 dark:text-blue-200">
            {t('outline.selectedCount').replace('{count}', String(selection.length))}
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => runBulk('duplicate')}
              className="rounded px-1.5 py-0.5 text-[11px] text-blue-700 hover:bg-blue-100 dark:text-blue-200 dark:hover:bg-blue-900"
            >
              {t('guide.duplicate')}
            </button>
            <button
              type="button"
              onClick={() => runBulk('delete')}
              className="rounded px-1.5 py-0.5 text-[11px] text-red-600 hover:bg-red-100 dark:text-red-300 dark:hover:bg-red-950"
            >
              {t('guide.delete')}
            </button>
          </div>
        </div>
      ) : null}

      {searching && visibleIds && visibleIds.size === 0 ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('outline.noMatch')}</p>
      ) : (
        <LayerRow
          node={root}
          selectedId={selectedId}
          multiIds={multi}
          dropPreview={dropPreview}
          collapsed={visibleCollapsed}
          visibleIds={visibleIds}
          searching={searching}
          onSelect={handleSelect}
          onToggle={onToggle}
          onContextMenu={handleContextMenu}
          depth={0}
          disableDrag
          labelOf={rowLabel}
        />
      )}
      {menu ? <ContextMenu menu={menu} onClose={closeMenu} /> : null}
    </div>
  )
}
