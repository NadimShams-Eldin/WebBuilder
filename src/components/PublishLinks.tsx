import { useI18n } from '../editor/useI18n.ts'
import type { PublishHrefs } from '../editor/share.ts'

/** The ready-to-share block of the publish dialog: the share link, the
 *  optional portable link and the open-in-new-tab action. */
export function PublishLinks({
  hrefs,
  copiedKind,
  onCopy,
}: {
  hrefs: PublishHrefs
  copiedKind: 'share' | 'local' | null
  onCopy: (kind: 'share' | 'local', value: string) => void
}) {
  const { t } = useI18n()
  return (
    <>
      <div className="space-y-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
        <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          {t('publish.ready')}
        </p>
        <label className="block space-y-1">
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('publish.shareLink')}
          </span>
          <div className="flex gap-2">
            <input
              readOnly
              value={hrefs.shareHref}
              className="min-w-0 flex-1 rounded-md border border-neutral-300 bg-neutral-50 px-2 py-1 font-mono text-xs dark:border-neutral-600 dark:bg-neutral-800"
            />
            <button
              type="button"
              className="rounded-md border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-600"
              onClick={() => void onCopy('share', hrefs.shareHref)}
            >
              {copiedKind === 'share' ? t('publish.copied') : t('publish.copy')}
            </button>
          </div>
        </label>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {hrefs.portable ? t('publish.portableHint') : t('publish.localHint')}
        </p>
        {hrefs.portable ? (
          <label className="block space-y-1">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('publish.localLink')}
            </span>
            <div className="flex gap-2">
              <input
                readOnly
                value={hrefs.localHref}
                className="min-w-0 flex-1 rounded-md border border-neutral-300 bg-neutral-50 px-2 py-1 font-mono text-xs dark:border-neutral-600 dark:bg-neutral-800"
              />
              <button
                type="button"
                className="rounded-md border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-600"
                onClick={() => void onCopy('local', hrefs.localHref)}
              >
                {copiedKind === 'local' ? t('publish.copied') : t('publish.copy')}
              </button>
            </div>
          </label>
        ) : null}
        <a
          href={hrefs.shareHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-900"
        >
          {t('publish.open')}
        </a>
      </div>
    </>
  )
}
