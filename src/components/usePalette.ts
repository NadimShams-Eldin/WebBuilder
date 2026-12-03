import {
  useEffect,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react'
import { filterCommands, nextCommandIndex, type CommandItem } from '../editor/commands.ts'

/**
 * Keyboard, query and scroll behaviour for the command palette: the active row
 * follows the arrows, Enter runs the active command, Escape closes, and the
 * active row stays scrolled into view. The filtered list is derived here
 * because the query lives here.
 */
export function usePalette<T extends CommandItem>({
  commands,
  onClose,
  onRun,
  inputRef,
  listRef,
}: {
  commands: T[]
  onClose: () => void
  onRun: (command: T) => void
  inputRef: RefObject<HTMLInputElement | null>
  listRef: RefObject<HTMLDivElement | null>
}) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const visible = filterCommands(commands, query)

  useEffect(() => {
    inputRef.current?.focus()
  }, [inputRef])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    const item = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)
    item?.scrollIntoView({ block: 'nearest' })
  }, [active, listRef])

  const changeQuery = (value: string) => {
    setQuery(value)
    setActive(0)
  }

  const runAt = (index: number) => {
    const command = visible[index]
    if (!command || command.disabled) return
    onRun(command)
  }

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((current) => nextCommandIndex(visible, current, event.key === 'ArrowDown' ? 1 : -1))
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      runAt(active)
    }
  }

  return { query, visible, changeQuery, active, setActive, inputRef, listRef, runAt, onKeyDown }
}
