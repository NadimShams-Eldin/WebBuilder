import type { KeyboardEvent } from 'react'
import type { MenuDef } from './menuModel.ts'

/** Renders one open menu. Arrow keys walk the enabled items, and every
 *  selection closes the menu before acting so focus never lands nowhere. */
export function MenuDropdown({ menu, onDone }: { menu: MenuDef; onDone: () => void }) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const items = [...event.currentTarget.querySelectorAll('button:not([disabled])')]
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    const next =
      event.key === 'ArrowDown'
        ? (items[(index + 1) % items.length] as HTMLElement | undefined)
        : (items[(index - 1 + items.length) % items.length] as HTMLElement | undefined)
    next?.focus()
  }

  return (
    <div
      role="menu"
      aria-label={menu.label}
      className="absolute start-0 mt-1 min-w-52 rounded-md border border-neutral-200 bg-white py-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
      onKeyDown={onKeyDown}
    >
      {menu.items.map((item, index) =>
        item.kind === 'separator' ? (
          <div key={`sep-${index}`} className="my-1 h-px bg-neutral-100 dark:bg-neutral-800" />
        ) : (
          <button
            key={`${menu.id}-${index}`}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            className={
              item.disabled
                ? 'flex w-full items-center gap-2 px-3 py-1.5 text-start text-xs text-neutral-300 dark:text-neutral-600'
                : 'flex w-full items-center gap-2 px-3 py-1.5 text-start text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800'
            }
            onClick={() => {
              onDone()
              item.onSelect()
            }}
          >
            <span className="w-3 text-blue-600 dark:text-blue-400">{item.checked ? '•' : ''}</span>
            <span className="flex-1 truncate">{item.label}</span>
          </button>
        ),
      )}
    </div>
  )
}
