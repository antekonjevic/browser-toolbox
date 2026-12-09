// Git branch names from issue titles.
import { removeAccents } from './accents.js'
import { ToolError } from '#toolkit/tool-error.js'

/** Words of a title in lowercase ASCII: accents removed, everything else a word break. */
function words(text) {
  return removeAccents(text)
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/**
 * A branch name such as "feature/PROJ-12-add-login-page". The words are cut at
 * a word boundary to fit `maxLength`; the type and ticket are always kept.
 */
export function branchName(
  title,
  { type = '', ticket = '', separator = '-', maxLength = 60 } = {},
) {
  // A ticket ID keeps its capitals (PROJ-12) but nothing Git would refuse.
  const id = ticket
    .trim()
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const prefix = (type ? `${type}/` : '') + (id ? id + separator : '')
  const room = maxLength - prefix.length
  const kept = []
  for (const word of words(title)) {
    if ([...kept, word].join(separator).length > room) break
    kept.push(word)
  }
  if (kept.length === 0) {
    const [first] = words(title)
    if (!first) throw new ToolError('Enter a title with at least one letter or digit.')
    // One very long word: cut it rather than return only the prefix.
    if (room < 1)
      throw new ToolError(
        'The type and ticket leave no room for the title. Raise the maximum length.',
      )
    kept.push(first.slice(0, room))
  }
  return prefix + kept.join(separator)
}
