// Pure helpers behind the tool registry. src/registry.js feeds them the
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

/**
 * True when every word of the query appears in the tool's title, slug,
 * keywords or aliases (case and accents ignored). An empty query matches.
 */
export function matchesQuery(tool, query) {
  const words = fold(query).split(/\s+/).filter(Boolean)
  const haystack = fold(
    [tool.title, tool.slug, ...(tool.keywords ?? []), ...(tool.aliases ?? [])].join(' '),
  )
  return words.every((word) => haystack.includes(word))
}

/** Filters each group's tools by the query, dropping groups left empty. */
export function filterGroups(groups, query) {
  return groups
    .map((group) => ({ ...group, tools: group.tools.filter((tool) => matchesQuery(tool, query)) }))
    .filter((group) => group.tools.length > 0)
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
