import type { Project } from './types.ts'

export type ProjectCommitPatch = {
  project: Project
  selectedId?: string | null
  activePageId?: string | null
  projectTrusted?: boolean
} & Record<string, unknown>
