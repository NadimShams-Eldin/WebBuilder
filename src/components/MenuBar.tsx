import { useEffect, useRef, useState } from 'react'
import { withoutDemoHref } from '../editor/demoMode.ts'
import { useI18n } from '../editor/useI18n.ts'
import { MenuDropdown } from './MenuDropdown.tsx'
import { useMenuBarModel } from './useMenuBarModel.ts'

function Logo() {
  return (
    <span className="flex h-6 w-6 items-center justify-center rounded bg-neutral-900 text-[11px] font-bold text-white dark:bg-neutral-100 dark:text-neutral-900">
      ق
    </span>
  )
}

/** The demo badge, with the exit that returns to the real editor. */
function DemoBadge() {
  const { t } = useI18n()
  return (
    <span className="me-2 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
      {t('demo.badge')}
      <button
        type="button"
        title={t('demo.exitHint')}
        className="rounded-full px-1.5 py-0.5 text-[10px] text-blue-700 underline underline-offset-2 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900"
        onClick={() => {
          const url = withoutDemoHref(window.location.href)
          window.location.replace(url)
        }}
      >
        {t('demo.exit')}
      </button>
    </span>
  )
}

export function MenuBar() {
  const { t } = useI18n()
  const [open, setOpen] = useState<string | null>(null)
  const [aboutOpen, setAboutOpen] = useState(false)
  const { menus, preview, demoMode, toggleWorkspace, publishSite } = useMenuBarModel({
    openAbout: () => setAboutOpen(true),
  })
  const barRef = useRef<HTMLDivElement>(null)
  const lastMenuRef = useRef<string | null>(null)

  // When a menu opens, move focus to its first enabled item so arrow keys work.
  useEffect(() => {
    if (!open) return
    const item = barRef.current?.querySelector<HTMLElement>('[role="menu"] button:not([disabled])')
    item?.focus()
  }, [open])

  // A menu that closes hands the focus back to its trigger — but only when the
  // focus was actually lost. A click outside already put it somewhere, and
  // stealing it back would undo that.
  useEffect(() => {
    if (open) {
      lastMenuRef.current = open
      return
    }
    const id = lastMenuRef.current
    lastMenuRef.current = null
    if (!id || document.activeElement !== document.body) return
    barRef.current?.querySelector<HTMLElement>(`[data-menu-trigger="${id}"]`)?.focus()
  }, [open])

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      if (!barRef.current?.contains(event.target as Node)) setOpen(null)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div
      ref={barRef}
      className="relative z-30 flex items-center gap-1 border-b border-neutral-200 bg-white px-2 py-1 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <Logo />
      <span className="me-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200">
        {t('app.name')}
      </span>
      {demoMode ? <DemoBadge /> : null}

      {menus.map((menu) => (
        <div key={menu.id} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open === menu.id}
            data-menu-trigger={menu.id}
            className={
              open === menu.id
                ? 'rounded bg-neutral-100 px-2 py-1 text-xs font-medium text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100'
                : 'rounded px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
            }
            onClick={() => setOpen(open === menu.id ? null : menu.id)}
            onMouseEnter={() => (open ? setOpen(menu.id) : undefined)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                setOpen(menu.id)
              }
            }}
          >
            {menu.label}
          </button>
          {open === menu.id ? <MenuDropdown menu={menu} onDone={() => setOpen(null)} /> : null}
        </div>
      ))}

      <div className="ms-auto flex items-center gap-2">
        <button
          type="button"
          className="rounded px-2 py-1 text-xs text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          onClick={toggleWorkspace}
        >
          {preview ? t('menu.compose') : t('menu.preview')}
        </button>
        <button
          type="button"
          className="rounded border border-blue-600 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950"
          onClick={publishSite}
        >
          {t('header.publish')}
        </button>
      </div>

      {aboutOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-4 shadow-xl dark:bg-neutral-900">
            <h2 className="mb-2 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
              {t('menu.about')}
            </h2>
            <p className="mb-3 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              {t('menu.aboutText')}
            </p>
            <button
              type="button"
              className="w-full rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-900"
              onClick={() => setAboutOpen(false)}
            >
              {t('about.close')}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
