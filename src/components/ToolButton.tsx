import type { ReactNode } from 'react'

/** One toolbar icon button, with the shared tone rules for disabled and active. */
export function ToolButton({
  title,
  onClick,
  disabled,
  active,
  children,
}: {
  title: string
  onClick: () => void
  disabled?: boolean
  active?: boolean
  children: ReactNode
}) {
  const tone = disabled
    ? 'text-neutral-300 dark:text-neutral-600'
    : active
      ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
      : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-7 items-center justify-center rounded-md px-1.5 ${tone}`}
    >
      {children}
    </button>
  )
}

/** The thin separator between toolbar groups. */
export function Divider() {
  return <span className="mx-1 h-5 w-px bg-neutral-200 dark:bg-neutral-700" />
}
