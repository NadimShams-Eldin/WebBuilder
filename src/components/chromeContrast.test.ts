import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

/** The editor chrome used neutral-400 for muted text in light mode: 2.58:1 on
 *  white, far below the 4.5:1 that WCAG 1.4.3 asks of body text. The dark
 *  variant is fine (6.94:1 on neutral-900), so this gate only looks at the
 *  light mode tokens. */

const SRC = join(import.meta.dirname, '..')

function tsxFiles(dir: string): string[] {
  const found: string[] = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) found.push(...tsxFiles(path))
    else if (path.endsWith('.tsx')) found.push(path)
  }
  return found
}

/** Every class token that paints text neutral-400 outside the dark variant. */
function lightNeutral400(file: string): string[] {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/)
  const pattern = /(?:^|[\s"'`])((?:[a-z-]+:)*)text-neutral-400(?![\w-])/g
  const hits: string[] = []
  lines.forEach((line, index) => {
    pattern.lastIndex = 0
    let match = pattern.exec(line)
    while (match) {
      if (!match[1].includes('dark:')) hits.push(`${file}:${index + 1}: ${line.trim()}`)
      match = pattern.exec(line)
    }
  })
  return hits
}

/** A muted text token that only knows the light mode: the dark theme then
 *  paints it on a dark surface and the contrast collapses (neutral-600 on
 *  neutral-900 is 2.29:1). Every such token needs its dark counterpart in
 *  the same class string. */
function unpairedTextTokens(file: string): string[] {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/)
  const strings = /'([^'\n]*)'|"([^"\n]*)"/g
  const light = /(?:^|[\s])(?:[a-z-]+:)*text-neutral-(?:300|400|500|600)(?![\w-])/
  const dark = /dark:(?:[a-z-]+:)*text-neutral-/
  const hits: string[] = []
  lines.forEach((line, index) => {
    strings.lastIndex = 0
    let match = strings.exec(line)
    while (match) {
      const body = match[1] ?? match[2]
      if (light.test(body) && !dark.test(body)) {
        hits.push(`${file}:${index + 1}: ${body.trim().slice(0, 90)}`)
      }
      match = strings.exec(line)
    }
  })
  return hits
}

describe('editor chrome contrast', () => {
  it('keeps neutral-400 out of the light mode text', () => {
    const offenders = tsxFiles(SRC).flatMap(lightNeutral400)
    assert.deepEqual(offenders, [])
  })

  it('gives every muted text token a dark counterpart', () => {
    const offenders = tsxFiles(join(SRC, 'components')).flatMap(unpairedTextTokens)
    assert.deepEqual(offenders, [])
  })
})
