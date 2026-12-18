import type { CommandItem } from '../editor/commands.ts'
import { paletteOptionId } from './paletteIds.ts'

/** The palette's result list: one row per command with its group and shortcut.
 *  Each row carries the id the input points at with aria-activedescendant. */
export function PaletteResults<T extends CommandItem>({
  commands,
  active,
  emptyLabel,
  listId,
  onRun,
  onActiveChange,
}: {
  commands: T[]
  active: number
  emptyLabel: string
  listId: string
  onRun: (index: number) => void
  onActiveChange: (index: number) => void
}) {
  if (commands.length === 0) {
    return (
      <p className="px-3 py-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
        {emptyLabel}
      </p>
    )
  }

  return (
    <>
      {commands.map((command, index) => (
        <button
          key={command.id}
          type="button"
          id={paletteOptionId(listId, command.id)}
          role="option"
          tabIndex={-1}
          aria-selected={index === active}
          data-index={index}
          disabled={command.disabled}
          onPointerEnter={() => onActiveChange(index)}
          onClick={() => onRun(index)}
          className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-start text-sm ${
            index === active
              ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
              : 'text-neutral-700 dark:text-neutral-200'
          } disabled:opacity-40`}
        >
          <span className="flex-1 truncate">{command.label}</span>
          {command.group ? (
            <span
              className={`shrink-0 text-[11px] ${
                index === active
                  ? 'text-white/70 dark:text-neutral-900/60'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {command.group}
            </span>
          ) : null}
          {command.shortcut ? (
            <kbd
              className={`shrink-0 rounded border px-1.5 py-0.5 text-[11px] ${
                index === active
                  ? 'border-white/40 text-white/80 dark:border-neutral-900/40 dark:text-neutral-900/70'
                  : 'border-neutral-300 text-neutral-500 dark:text-neutral-400 dark:border-neutral-600'
              }`}
            >
              {command.shortcut}
            </kbd>
          ) : null}
        </button>
      ))}
    </>
  )
}
