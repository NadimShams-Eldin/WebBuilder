import { createId, createNode } from './createNode.ts'
import type { Page, Project, ProjectLanguage, Theme } from './types.ts'
import { defaultDesign } from './designTokens.ts'

export const DEFAULT_THEME: Theme = {
  fontFamily: 'system-ui, sans-serif',
  backgroundColor: '#ffffff',
  textColor: '#171717',
  direction: 'rtl',
}

/** The language a new project's content is written in. */
export const DEFAULT_LANGUAGE: ProjectLanguage = 'ar'

export function createPage(name = 'الصفحة الرئيسية', slug = 'index'): Page {
  return {
    id: createId('p'),
    name,
    slug,
    root: createNode('container'),
  }
}

export function createProject(name = 'مشروع جديد'): Project {
  return {
    id: createId('prj'),
    name,
    // the content language is written, not derived: it answers a different
    // question than the layout direction does
    language: DEFAULT_LANGUAGE,
    theme: { ...DEFAULT_THEME },
    design: defaultDesign(),
    pages: [createPage()],
    assets: [],
    components: [],
  }
}
