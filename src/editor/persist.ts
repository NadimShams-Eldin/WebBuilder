import { PROJECT_JSON_VERSION, sanitizeProject } from './projectJson.ts'
import type { Project } from './types.ts'

export const PROJECT_STORAGE_KEY = 'qitma-project'
export const TRUST_SESSION_VERSION = 1

export type SaveResult = { ok: true } | { ok: false; error: 'quota' | 'unavailable' | 'unknown' }

export type PersistedSession = {
  project: Project
  activePageId: string | null
  /** true only when the project was produced inside the app and never entered
   *  from an untrusted source (imported file, share link, published catalog).
   *  Missing or false means the canvas must run without allow-same-origin. */
  trusted?: boolean
}

export function serializeSession(session: PersistedSession): string {
  return JSON.stringify({
    project: { ...session.project, version: PROJECT_JSON_VERSION },
    activePageId: session.activePageId,
    trusted: session.trusted === true,
    trustVersion: TRUST_SESSION_VERSION,
  })
}

export function parsePersistedSession(raw: string | null): PersistedSession | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as {
      project?: unknown
      activePageId?: unknown
      trusted?: unknown
      trustVersion?: unknown
    }
    const project = sanitizeProject(parsed.project ?? parsed)
    if (!project) return null
    const activePageId =
      typeof parsed.activePageId === 'string' &&
      project.pages.some((page) => page.id === parsed.activePageId)
        ? parsed.activePageId
        : (project.pages[0]?.id ?? null)
    return {
      project,
      activePageId,
      trusted: parsed.trusted === true && parsed.trustVersion === TRUST_SESSION_VERSION,
    }
  } catch {
    return null
  }
}

export function loadPersistedSession(
  storage: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined'
    ? null
    : localStorage,
): PersistedSession | null {
  if (!storage) return null
  try {
    return parsePersistedSession(storage.getItem(PROJECT_STORAGE_KEY))
  } catch {
    return null
  }
}

export function savePersistedSession(
  session: PersistedSession,
  storage: Pick<Storage, 'setItem'> | null = typeof localStorage === 'undefined'
    ? null
    : localStorage,
): SaveResult {
  if (!storage) return { ok: false, error: 'unavailable' }
  try {
    storage.setItem(PROJECT_STORAGE_KEY, serializeSession(session))
    return { ok: true }
  } catch (error) {
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      return { ok: false, error: 'quota' }
    }
    return { ok: false, error: 'unknown' }
  }
}

/** Approximate serialized size of a session, used to warn before hitting the quota. */
export function estimateProjectBytes(session: PersistedSession): number {
  return new TextEncoder().encode(serializeSession(session)).length
}

/** Above this size a session is close to the ~5MB localStorage quota. */
export const STORAGE_WARN_BYTES = 4_000_000

export function clearPersistedSession(
  storage: Pick<Storage, 'removeItem'> | null = typeof localStorage === 'undefined'
    ? null
    : localStorage,
): void {
  if (!storage) return
  try {
    storage.removeItem(PROJECT_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}
