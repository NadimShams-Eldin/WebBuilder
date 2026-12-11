import { useMemo } from 'react'
import { projectFileName } from '../editor/projectJson.ts'
import { translate } from '../editor/i18n.ts'
import { useEditorStore } from '../editor/store.ts'

/** The Adobe bridge's ceiling on the theme.css text: a theme is a few KB, so
 *  a megabyte is already absurd — the file is read and scanned whole. */
const MAX_CSS_BYTES = 1_000_000

function downloadJson(name: string, content: string) {
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

export function useProjectIO() {
  const project = useEditorStore((s) => s.project)
  const exportProjectJson = useEditorStore((s) => s.exportProjectJson)
  const exportSiteZip = useEditorStore((s) => s.exportSiteZip)
  const publishSite = useEditorStore((s) => s.publishSite)
  const importProjectJson = useEditorStore((s) => s.importProjectJson)
  const importDesignCss = useEditorStore((s) => s.importDesignCss)
  const locale = useEditorStore((s) => s.locale)

  return useMemo(
    () => ({
      importProject: () => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = 'application/json,.json'
        input.addEventListener('change', () => {
          const file = input.files?.[0]
          if (!file) return
          void file.text().then((raw) => importProjectJson(raw))
        })
        input.click()
      },
      importDesign: () => {
        const input = document.createElement('input')
        input.type = 'file'
        input.accept = 'text/css,.css'
        input.addEventListener('change', () => {
          const file = input.files?.[0]
          if (!file) return
          if (file.size > MAX_CSS_BYTES) {
            useEditorStore.setState({ lastInsertError: translate(locale, 'adobe.tooBig') })
            return
          }
          file
            .text()
            .then((raw) => void importDesignCss(raw))
            .catch(() =>
              useEditorStore.setState({
                lastInsertError: translate(locale, 'adobe.unreadable'),
              }),
            )
        })
        input.click()
      },
      exportProject: () => downloadJson(projectFileName(project), exportProjectJson()),
      exportSite: async () => exportSiteZip(),
      publishSite: async () => publishSite(),
    }),
    [
      project,
      exportProjectJson,
      exportSiteZip,
      publishSite,
      importProjectJson,
      importDesignCss,
      locale,
    ],
  )
}
