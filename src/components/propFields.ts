import type { Node, NodeProps } from '../editor/types.ts'

/** Reads a prop value back as a string for an input. */
export function propToInput(node: Node, key: string): string {
  const value = node.props[key as keyof NodeProps]
  if (Array.isArray(value)) return value.join('\n')
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (value === undefined || value === null) return ''
  return String(value)
}

/** Turns an input value back into the prop patch for that key. */
export function inputToProp(key: string, raw: string): NodeProps {
  if (key === 'items' || key === 'options') {
    return { [key]: raw.split('\n') } as NodeProps
  }
  if (
    key === 'ordered' ||
    key === 'checked' ||
    key === 'disabled' ||
    key === 'controls' ||
    key === 'autoplay' ||
    key === 'loop' ||
    key === 'open'
  ) {
    return { [key]: raw === 'true' } as NodeProps
  }
  if (key === 'level') {
    const level = Number(raw)
    return { level: (level >= 1 && level <= 6 ? level : 2) as NodeProps['level'] }
  }
  if (key === 'interval') {
    // the carousel's rotation interval: a whole second in 1..60, or unset
    const seconds = Number(raw)
    return {
      interval: Number.isInteger(seconds) && seconds >= 1 && seconds <= 60 ? seconds : undefined,
    } as NodeProps
  }
  return { [key]: raw } as NodeProps
}
