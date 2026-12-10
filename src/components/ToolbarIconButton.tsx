import type { ReactNode } from 'react'

/** The 16px stroke icon every toolbar action draws with. */
export function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const BUTTON_CLASS =
  'flex h-6 w-6 items-center justify-center rounded text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'

const DANGER_CLASS =
  'flex h-6 w-6 items-center justify-center rounded text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950'

/** The small square button the selection toolbar builds its actions from:
 *  one icon, one accessible label, one optional tooltip. */
export function ToolbarIconButton({
  label,
  title,
  onClick,
  danger,
  children,
}: {
  label: string
  title?: string
  onClick: () => void
  danger?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className={danger ? DANGER_CLASS : BUTTON_CLASS}
      title={title ?? label}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
