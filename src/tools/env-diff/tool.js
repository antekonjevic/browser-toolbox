// Compares two .env files by key: which keys only one file has, and which
// have different values. A key set twice counts with its last value, as
// shells and most loaders read it.
import { parseEnv } from '../../lib/env.js'
import { ToolError } from '../../lib/tool-error.js'

function read(text, side) {
  const { entries, errors } = parseEnv(text)
  if (errors.length > 0) {
    const [{ line, message }] = errors
    const more = errors.length > 1 ? ` (and ${errors.length - 1} more)` : ''
    throw new ToolError(`${side}, line ${line}: ${message}${more}`)
  }
  return new Map(entries.map(({ key, value }) => [key, value]))
}

/** Returns { onlyLeft, onlyRight, changed: [{ key, before, after }], same }, keys in file order. */
export function diffEnv(left, right) {
  const a = read(left, 'First file')
  const b = read(right, 'Second file')
  const result = { onlyLeft: [], onlyRight: [], changed: [], same: [] }
  for (const [key, value] of a) {
    if (!b.has(key)) result.onlyLeft.push(key)
    else if (b.get(key) === value) result.same.push(key)
    else result.changed.push({ key, before: value, after: b.get(key) })
  }
  for (const key of b.keys()) if (!a.has(key)) result.onlyRight.push(key)
  return result
}

const section = (title, lines) =>
  lines.length === 0 ? [] : ['', `${title} (${lines.length}):`, ...lines.map((line) => `  ${line}`)]

/** The comparison as text. Values are shown only when asked for: they are often secrets. */
export function envReport({ onlyLeft, onlyRight, changed, same }, { showValues = false } = {}) {
  const head =
    onlyLeft.length + onlyRight.length + changed.length === 0
      ? `The files match: ${same.length} ${same.length === 1 ? 'key' : 'keys'}, all with the same values.`
      : `${same.length} the same, ${changed.length} different, ${onlyLeft.length} only in the first file, ${onlyRight.length} only in the second.`
  return [
    head,
    ...section('Only in the first file', onlyLeft),
    ...section('Only in the second file', onlyRight),
    ...section(
      'Different values',
      changed.map(({ key, before, after }) =>
        showValues ? `${key}: ${JSON.stringify(before)} → ${JSON.stringify(after)}` : key,
      ),
    ),
  ].join('\n')
}

export const SAMPLE = [
  '# .env.example\nDATABASE_URL=postgres://localhost/app\nPORT=3000\nDEBUG=false\nSENTRY_DSN=',
  '# .env\nDATABASE_URL=postgres://localhost/app\nPORT=8080\nAPI_KEY=abc123',
]
