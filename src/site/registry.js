// Pure helpers behind the tool registry. all-tools.js feeds them the
// meta.js files; tests feed them sample data.
import { levenshtein } from './levenshtein.js'

/** The one place tool URLs are built: always with a trailing slash. */
export function toolPath(slug) {
  return `/${slug}/`
}

/**
 * Sorts tools by title and groups them in category order. Categories without
 * tools are left out. Throws on a tool whose category doesn't exist.
 */
export function buildRegistry(metas, categories) {
  const known = new Set(categories.map((category) => category.id))
  for (const meta of metas) {
    if (!known.has(meta.category)) {
      throw new Error(`Unknown category "${meta.category}" in tool "${meta.slug}"`)
    }
  }
  const tools = [...metas].sort((a, b) =>
    a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }),
  )
  const bySlug = new Map(tools.map((tool) => [tool.slug, tool]))
  const groups = categories
    .map((category) => ({ ...category, tools: tools.filter((t) => t.category === category.id) }))
    .filter((group) => group.tools.length > 0)
  return { tools, bySlug, groups }
}

// NFKD splits accented letters into base letter + combining mark (\p{M}), which is then removed.
const fold = (text) => text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')

// Letters and digits in runs: "SHA-256 hash" gives sha, 256 and hash.
const split = (text) => fold(text).match(/[\p{L}\p{N}]+/gu) ?? []

// The words a search can start at. A number at the end of a word counts as a
// word too, so that "64" finds Base64.
const starts = (words) =>
  words.flatMap((word) => {
    const number = word.match(/(?<=\p{L})\p{N}+$/u)
    return number ? [word, number[0]] : [word]
  })

// What a tool is searched by, worked out once per tool.
const indexes = new WeakMap()
function indexOf(tool) {
  let index = indexes.get(tool)
  if (!index) {
    const title = split(tool.title)
    index = {
      title: title.join(' '),
      titleWords: starts(title),
      otherWords: starts(
        split([tool.slug, ...(tool.keywords ?? []), ...(tool.aliases ?? [])].join(' ')),
      ),
    }
    indexes.set(tool, index)
  }
  return index
}

// How well one word of the query fits: 3 at the start of a word of the title,
// 2 at the start of a word of the slug, keywords or aliases, 1 inside a word
// (only for three letters or more, so that "ai" does not find "email"), else 0.
function wordScore({ titleWords, otherWords }, word) {
  if (titleWords.some((other) => other.startsWith(word))) return 3
  if (otherWords.some((other) => other.startsWith(word))) return 2
  const inside = (other) => other.includes(word)
  return word.length >= 3 && (titleWords.some(inside) || otherWords.some(inside)) ? 1 : 0
}

/**
 * How well a tool fits a query, 0 for not at all. Every word of the query has
 * to fit (case and accents ignored). From best to worst: the query is the
 * title (5), the title starts with it (4), then the weakest of its words as
 * `wordScore` rates them. A query without letters or digits fits every tool.
 */
export function scoreTool(tool, query) {
  const words = split(query)
  if (words.length === 0) return 1
  const index = indexOf(tool)
  const weakest = Math.min(...words.map((word) => wordScore(index, word)))
  if (weakest === 0) return 0
  const phrase = words.join(' ')
  if (index.title === phrase) return 5
  return index.title.startsWith(phrase) ? 4 : weakest
}

/** True when the tool fits the query; see `scoreTool`. */
export const matchesQuery = (tool, query) => scoreTool(tool, query) > 0

/** The tools that fit the query, best first; equal ones keep their order. */
export function rankTools(tools, query) {
  return tools
    .map((tool) => ({ tool, score: scoreTool(tool, query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ tool }) => tool)
}

/** Filters each group's tools by the query, dropping groups left empty. */
export function filterGroups(groups, query) {
  return groups
    .map((group) => ({ ...group, tools: group.tools.filter((tool) => matchesQuery(tool, query)) }))
    .filter((group) => group.tools.length > 0)
}

/**
 * How far a scrolling box has to move for a part of it to be seen: 0 when the
 * part is in view, else the distance that puts it in the middle. Both are
 * given as { top, bottom } on the screen.
 */
export function scrollToShow(box, part) {
  if (part.top >= box.top && part.bottom <= box.bottom) return 0
  return (part.top + part.bottom) / 2 - (box.top + box.bottom) / 2
}

/**
 * The trailing-slash form of a page address, or null when the address already
 * ends with a slash or names a file (its last part contains a dot).
 */
export function withTrailingSlash(pathname) {
  if (pathname.endsWith('/')) return null
  const last = pathname.slice(pathname.lastIndexOf('/') + 1)
  return last.includes('.') ? null : `${pathname}/`
}

/** The slug in a catch-all route value such as "base64-encode/", or null. */
export function slugFromSplat(splat = '') {
  const slug = splat.replace(/\/+$/, '')
  return slug && !slug.includes('/') ? slug : null
}

/**
 * Tools whose slugs are close to the last part of a mistyped address, for the
 * 404 page: near misses by edit distance, plus slugs containing that part.
 */
export function suggestTools(pathname, tools, limit = 5) {
  const target = pathname.toLowerCase().split('/').filter(Boolean).at(-1) ?? ''
  if (target.length < 3) return []
  const allowed = Math.max(2, Math.floor(target.length * 0.4))
  return tools
    .map((tool) => ({
      tool,
      distance: tool.slug.includes(target) ? 0 : levenshtein(target, tool.slug),
    }))
    .filter(({ distance }) => distance <= allowed)
    .sort((a, b) => a.distance - b.distance || a.tool.title.localeCompare(b.tool.title, 'en'))
    .slice(0, limit)
    .map(({ tool }) => tool)
}
