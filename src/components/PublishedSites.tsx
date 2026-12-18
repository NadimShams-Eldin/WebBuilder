import { useI18n } from '../editor/useI18n.ts'
import { SHARE_ID_PARAM, type PublishedSite } from '../editor/share.ts'

/** The browser's published-site history, each with its unpublish button. */
export function PublishedSites({
  sites,
  onUnpublish,
}: {
  sites: PublishedSite[]
  onUnpublish: (siteId: string) => void
}) {
  const { t } = useI18n()
  return (
    <>
      <section className="space-y-2">
        <h3 className="text-xs font-semibold tracking-wide text-neutral-500 dark:text-neutral-400 uppercase">
          {t('publish.history')}
        </h3>
        <ul className="space-y-1">
          {sites.map((site) => (
            <li
              key={site.id}
              className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/60"
            >
              <a
                className="min-w-0 flex-1 truncate text-xs text-blue-700 dark:text-blue-300"
                href={`?${SHARE_ID_PARAM}=${encodeURIComponent(site.id)}`}
                target="_blank"
                rel="noreferrer"
              >
                {site.name}
              </a>
              <button
                type="button"
                className="text-[11px] text-neutral-500 dark:text-neutral-400 hover:text-red-600"
                onClick={() => onUnpublish(site.id)}
              >
                {t('publish.unpublish')}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
