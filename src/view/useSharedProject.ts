import { useEffect, useState } from 'react'
import { decodeSharePayload, findPublishedSite, parseShareLocation } from '../editor/share.ts'
import type { Project } from '../editor/types.ts'

type Status = 'loading' | 'ready' | 'missing'

export type SharedProject = {
  status: Status
  project: Project | null
  pageId: string | null
}

/**
 * Resolves the project behind a share location, whether the location is a
 * published site id or an inline `#q=` payload. A cancelled load must not set
 * state, so the effect reports the cancellation to the async work.
 */
export function useSharedProject(search: string, hash: string): SharedProject {
  const [status, setStatus] = useState<Status>(() =>
    parseShareLocation(search, hash) ? 'loading' : 'missing',
  )
  const [project, setProject] = useState<Project | null>(null)
  const [pageId, setPageId] = useState<string | null>(null)

  useEffect(() => {
    const request = parseShareLocation(search, hash)
    if (!request) return
    let cancelled = false
    const show = (next: Project) => {
      if (cancelled) return
      setProject(next)
      setPageId(next.pages[0]?.id ?? null)
      setStatus('ready')
    }
    const load = async () => {
      if (request.kind === 'catalog') {
        const site = findPublishedSite(request.id)
        if (cancelled) return
        if (!site) {
          setStatus('missing')
          return
        }
        show(site.project)
        return
      }
      const decoded = await decodeSharePayload(request.payload)
      if (cancelled) return
      if (!decoded) {
        setStatus('missing')
        return
      }
      show(decoded)
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [search, hash])

  return { status, project, pageId }
}
