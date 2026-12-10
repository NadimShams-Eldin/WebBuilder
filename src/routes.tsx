import { lazy } from 'react'

/** Editor route, loaded on demand so a share visitor never downloads it. */
export const App = lazy(() => import('./App.tsx'))

/** Read-only share viewer route. */
export const SiteViewer = lazy(() =>
  import('./view/SiteViewer.tsx').then((module) => ({ default: module.SiteViewer })),
)
