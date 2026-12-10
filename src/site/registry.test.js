import { describe, expect, it } from 'vitest'
import {
  buildRegistry,
  filterGroups,
  matchesQuery,
  rankTools,
  scoreTool,
  scrollToShow,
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
    expect(matchesQuery(base64, ' - ')).toBe(true)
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

  it('finds one or two letters only at the start of a word', () => {
    const salary = tool('salary-to-hourly', 'Annual salary to hourly', 'text', {
      keywords: ['email domain'],
    })
    expect(matchesQuery(salary, 'ai')).toBe(false)
    expect(matchesQuery(salary, 'ur')).toBe(false)
    expect(matchesQuery(salary, 'url')).toBe(true)
    expect(matchesQuery(salary, 'ho')).toBe(true)
    expect(matchesQuery(salary, 'do')).toBe(true)
  })

  it('finds the number at the end of a word', () => {
    expect(matchesQuery(base64, '64')).toBe(true)
    expect(matchesQuery(base64, 'base 64')).toBe(true)
    expect(matchesQuery(base64, '6')).toBe(true)
    expect(matchesQuery(base64, '4')).toBe(false)
  })
})

describe('scoreTool', () => {
  const sha = tool('sha256-hash-generator', 'SHA-256 hash generator', 'text', {
    keywords: ['checksum', 'sha2'],
  })

  it('rates the whole title highest, then its start, then its words', () => {
    expect(scoreTool(sha, 'sha-256 hash generator')).toBe(5)
    expect(scoreTool(sha, 'SHA 256')).toBe(4)
    expect(scoreTool(sha, 'sha')).toBe(4)
    expect(scoreTool(sha, 'hash')).toBe(3)
    expect(scoreTool(sha, 'gen sha')).toBe(3)
  })

  it('rates keywords and the slug below the title, and letters inside a word lowest', () => {
    expect(scoreTool(sha, 'check')).toBe(2)
    expect(scoreTool(sha, 'sha256')).toBe(2)
    expect(scoreTool(sha, 'hash check')).toBe(2)
    expect(scoreTool(sha, 'rat')).toBe(1)
    expect(scoreTool(sha, 'sum')).toBe(1)
    expect(scoreTool(sha, 'hash sum')).toBe(1)
    expect(scoreTool(sha, 'hash md5')).toBe(0)
  })

  it('reads a tool without keywords', () => {
    expect(scoreTool(metas[0], 'url')).toBe(4)
    expect(scoreTool(metas[0], 'btoa')).toBe(0)
  })
})

describe('rankTools', () => {
  const { tools } = buildRegistry(
    [
      tool('env-validator', '.env validator', 'text', { keywords: ['syntax'] }),
      tool('sales-tax-calculator', 'Sales tax calculator', 'text'),
      tool('tax', 'Tax', 'text'),
      tool('tax-return', 'Tax return', 'text'),
      tool('vat-calculator', 'VAT calculator', 'text', { keywords: ['tax on sales'] }),
    ],
    categories,
  )
  const slugs = (query) => rankTools(tools, query).map((one) => one.slug)

  it('puts the best fit first and leaves out what does not fit', () => {
    expect(slugs('tax')).toEqual([
      'tax',
      'tax-return',
      'sales-tax-calculator',
      'vat-calculator',
      'env-validator',
    ])
    expect(slugs('sales')).toEqual(['sales-tax-calculator', 'vat-calculator'])
  })

  it('keeps the order of the titles for equal fits and for an empty query', () => {
    expect(slugs('calc')).toEqual(['sales-tax-calculator', 'vat-calculator'])
    expect(slugs('')).toEqual(tools.map((one) => one.slug))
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

describe('scrollToShow', () => {
  const box = { top: 100, bottom: 500 }

  it('stays where it is when the part is in view', () => {
    expect(scrollToShow(box, { top: 100, bottom: 130 })).toBe(0)
    expect(scrollToShow(box, { top: 470, bottom: 500 })).toBe(0)
  })

  it('moves a part above or below the box to its middle', () => {
    expect(scrollToShow(box, { top: 1285, bottom: 1315 })).toBe(1000)
    expect(scrollToShow(box, { top: 485, bottom: 515 })).toBe(200)
    expect(scrollToShow(box, { top: 85, bottom: 115 })).toBe(-200)
  })
})
