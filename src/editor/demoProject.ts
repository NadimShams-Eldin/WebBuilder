import { addAssetToProject } from './assets.ts'
import { createComponentFromNode } from './components.ts'
import { createId } from './createNode.ts'
import { DEFAULT_THEME } from './createProject.ts'
import { buildAboutPage, buildHomePage, HERO_ART } from './demoSections.ts'
import type { Project } from './types.ts'

/** The sample project: two pages, one asset, one reusable component. */
export function createDemoProject(): Project {
  const homePageId = createId('p')
  const aboutPageId = createId('p')
  const { root, features, heroAssetId } = buildHomePage(aboutPageId)
  const aboutRoot = buildAboutPage(homePageId)

  const project: Project = {
    id: createId('prj'),
    name: 'قطمة',
    language: 'ar',
    theme: { ...DEFAULT_THEME, backgroundColor: '#f1f5f9' },
    pages: [
      {
        id: homePageId,
        name: 'الصفحة الرئيسية',
        slug: 'index',
        root,
      },
      {
        id: aboutPageId,
        name: 'الأصول',
        slug: 'about',
        root: aboutRoot,
      },
    ],
    assets: [],
    components: [],
  }

  const withAsset = addAssetToProject(project, {
    id: heroAssetId,
    name: 'لوحة البطل',
    mimeType: 'image/svg+xml',
    src: HERO_ART,
  })
  const firstCard = features.children[0]
  const saved = createComponentFromNode(withAsset, firstCard.id, homePageId, 'بطاقة ميزة')
  return saved?.project ?? withAsset
}
