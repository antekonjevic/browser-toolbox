import { describe, expect, it } from 'vitest'
import {
  buildRegistry,
  filterGroups,
  matchesQuery,
  slugFromSplat,
  suggestTools,
  toolPath,
  withTrailingSlash,
} from './registry.js'

const categories = [
  { id: 'encoding', label: 'Encoding and decoding' },
  { id: 'text', label: 'Text utilities' },
  { id: 'fun', label: 'Fun and games' },
]

const tool = (slug, title, category, extra = {}) => ({ slug, title, category, ...extra })

const metas = [
  tool('url-encode', 'URL encode', 'encoding'),
  tool('base64-decode', 'Base64 decode', 'encoding', { keywords: ['atob'] }),
  tool('word-counter', 'Word counter', 'text', { aliases: ['count-words'] }),
  tool('base64-encode', 'Base64 encode', 'encoding', { keywords: ['btoa'] }),
  tool('remove-accents', 'Remove accents (diacritics)', 'text', { keywords: ['Crème brûlée'] }),
]

describe('toolPath', () => {
  it('builds the address with a trailing slash', () => {
    expect(toolPath('base64-encode')).toBe('/base64-encode/')
  })
})

describe('buildRegistry', () => {
  const { tools, bySlug, groups } = buildRegistry(metas, categories)

  it('sorts tools by title', () => {
    expect(tools.map((t) => t.slug)).toEqual([
      'base64-decode',
      'base64-encode',
      'remove-accents',
      'url-encode',
      'word-counter',
    ])
  })

  it('finds tools by slug', () => {
    expect(bySlug.get('word-counter').title).toBe('Word counter')
    expect(bySlug.get('missing')).toBeUndefined()
  })

  it('groups tools in category order and leaves out empty categories', () => {
    expect(groups.map((g) => [g.id, g.label, g.tools.length])).toEqual([
      ['encoding', 'Encoding and decoding', 3],
      ['text', 'Text utilities', 2],
    ])
  })

  it('rejects a tool with an unknown category', () => {
    expect(() => buildRegistry([tool('x', 'X', 'nope')], categories)).toThrow(
      'Unknown category "nope" in tool "x"',
    )
  })
})

describe('matchesQuery', () => {
  const base64 = metas[3]

  it('matches everything for an empty or blank query', () => {
    expect(matchesQuery(base64, '')).toBe(true)
    expect(matchesQuery(base64, '   ')).toBe(true)
  })

  it('needs every word to appear in the title, slug, keywords or aliases', () => {
    expect(matchesQuery(base64, 'BASE64 enc')).toBe(true)
    expect(matchesQuery(base64, 'btoa')).toBe(true)
    expect(matchesQuery(base64, 'base64 decode')).toBe(false)
    expect(matchesQuery(metas[2], 'count-words')).toBe(true)
  })

  it('ignores accents on both sides', () => {
    expect(matchesQuery(metas[4], 'creme brulee')).toBe(true)
    expect(matchesQuery(metas[4], 'crème')).toBe(true)
  })
})

describe('filterGroups', () => {
  const { groups } = buildRegistry(metas, categories)

  it('keeps only matching tools and drops emptied groups', () => {
    const result = filterGroups(groups, 'base64')
    expect(result.map((g) => g.id)).toEqual(['encoding'])
    expect(result[0].tools.map((t) => t.slug)).toEqual(['base64-decode', 'base64-encode'])
  })

  it('returns every group for an empty query', () => {
    expect(filterGroups(groups, '')).toEqual(groups)
  })
})

describe('withTrailingSlash', () => {
  it.each([
    ['/base64-encode', '/base64-encode/'],
    ['/a/b', '/a/b/'],
    ['/base64-encode/', null],
    ['/', null],
    ['/robots.txt', null],
    ['/assets/app-1234.js', null],
  ])('%s → %s', (input, expected) => {
    expect(withTrailingSlash(input)).toBe(expected)
  })
})

describe('slugFromSplat', () => {
  it.each([
    ['base64-encode/', 'base64-encode'],
    ['base64-encode', 'base64-encode'],
    ['base64-encode//', 'base64-encode'],
    ['a/b/', null],
    ['', null],
    [undefined, null],
  ])('%s → %s', (input, expected) => {
    expect(slugFromSplat(input)).toBe(expected)
  })
})

describe('suggestTools', () => {
  const { tools } = buildRegistry(metas, categories)

  it('suggests near misses, closest first', () => {
    expect(suggestTools('/base64-encod/', tools).map((t) => t.slug)).toEqual([
      'base64-encode',
      'base64-decode',
    ])
  })

  it('suggests every slug that contains the typed text', () => {
    expect(suggestTools('/base64/', tools).map((t) => t.slug)).toEqual([
      'base64-decode',
      'base64-encode',
    ])
  })

  it('uses only the last part of the address', () => {
    expect(suggestTools('/tools/word-countr', tools).map((t) => t.slug)).toEqual(['word-counter'])
  })

  it('suggests nothing for very short or unrelated addresses', () => {
    expect(suggestTools('/', tools)).toEqual([])
    expect(suggestTools('/ab/', tools)).toEqual([])
    expect(suggestTools('/completely-unrelated-thing/', tools)).toEqual([])
  })

  it('returns at most `limit` tools', () => {
    expect(suggestTools('/e', tools, 1)).toEqual([])
    expect(suggestTools('/encode/', tools, 1).map((t) => t.slug)).toEqual(['base64-encode'])
  })
})
