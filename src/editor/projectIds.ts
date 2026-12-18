import { reserveIds } from './createNode.ts'
import { MAX_TREE_DEPTH } from './sanitize.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function collectId(value: unknown, ids: string[]): void {
  if (typeof value !== 'string') return
  const id = value.trim()
  if (id) ids.push(id)
}

function collectNodeIds(value: unknown, depth: number, ids: string[]): void {
  if (depth > MAX_TREE_DEPTH || !isRecord(value)) return
  collectId(value.id, ids)
  if (Array.isArray(value.interactions)) {
    for (const interaction of value.interactions) {
      if (isRecord(interaction)) collectId(interaction.id, ids)
    }
  }
  if (!Array.isArray(value.children)) return
  for (const child of value.children) collectNodeIds(child, depth + 1, ids)
}

function collectRootOwnerIds(value: unknown, ids: string[]): void {
  if (!isRecord(value)) return
  collectId(value.id, ids)
  collectNodeIds(value.root, 0, ids)
}

/** Every id a raw project carries. The ids are handed back to the minting
 *  sequence so it holds them back: the counter restarts with the page, and a
 *  reloaded app would otherwise hand out an id the stored project already
 *  owns — the same id as the page root, often. */
export function collectProjectIds(value: unknown): string[] {
  if (!isRecord(value)) return []
  const ids: string[] = []
  collectId(value.id, ids)
  if (Array.isArray(value.pages)) {
    for (const page of value.pages) collectRootOwnerIds(page, ids)
  }
  if (Array.isArray(value.assets)) {
    for (const asset of value.assets) {
      if (isRecord(asset)) collectId(asset.id, ids)
    }
  }
  if (Array.isArray(value.components)) {
    for (const component of value.components) collectRootOwnerIds(component, ids)
  }
  return ids
}

/** Reserves every id a raw project owns, so the ids minted afterwards cannot
 *  repeat one of them. */
export function reserveProjectIds(value: unknown): void {
  reserveIds(collectProjectIds(value))
}
