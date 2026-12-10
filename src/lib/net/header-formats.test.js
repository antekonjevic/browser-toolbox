import { describe, expect, it } from 'vitest'
import { HEADER_FORMAT_FIELD, formatHeaders, readOrigin, words } from './header-formats.js'

const headers = [
  ['X-Frame-Options', 'DENY'],
  ['Permissions-Policy', 'camera=(), geolocation=(self "https://a.example")'],
]

describe('formatHeaders', () => {
  it('writes plain headers when no format is given', () => {
    expect(formatHeaders(headers)).toBe(
      'X-Frame-Options: DENY\nPermissions-Policy: camera=(), geolocation=(self "https://a.example")',
    )
  })

  it('writes the configuration of each server', () => {
    expect(formatHeaders(headers, 'nginx')).toBe(
      [
        'add_header X-Frame-Options "DENY" always;',
        'add_header Permissions-Policy "camera=(), geolocation=(self \\"https://a.example\\")" always;',
      ].join('\n'),
    )
    expect(formatHeaders(headers, 'apache')).toBe(
      [
        '<IfModule mod_headers.c>',
        '  Header always set X-Frame-Options "DENY"',
        '  Header always set Permissions-Policy "camera=(), geolocation=(self \\"https://a.example\\")"',
        '</IfModule>',
      ].join('\n'),
    )
    expect(formatHeaders(headers, 'caddy')).toBe(
      [
        'header {',
        '\tX-Frame-Options "DENY"',
        '\tPermissions-Policy "camera=(), geolocation=(self \\"https://a.example\\")"',
        '}',
      ].join('\n'),
    )
    expect(formatHeaders(headers, 'netlify')).toBe(
      [
        '/*',
        '  X-Frame-Options: DENY',
        '  Permissions-Policy: camera=(), geolocation=(self "https://a.example")',
      ].join('\n'),
    )
    expect(formatHeaders([['X-Note', "it's"]], 'express')).toBe(
      [
        'app.use((req, res, next) => {',
        "  res.setHeader('X-Note', 'it\\'s')",
        '  next()',
        '})',
      ].join('\n'),
    )
  })

  it('writes vercel.json as JSON that reads back', () => {
    expect(JSON.parse(formatHeaders(headers, 'vercel'))).toEqual({
      headers: [
        {
          source: '/(.*)',
          headers: [
            { key: 'X-Frame-Options', value: 'DENY' },
            {
              key: 'Permissions-Policy',
              value: 'camera=(), geolocation=(self "https://a.example")',
            },
          ],
        },
      ],
    })
  })

  it('has a writer for every format of the field', () => {
    for (const { value } of HEADER_FORMAT_FIELD.data) {
      expect(formatHeaders(headers, value)).toContain('X-Frame-Options')
    }
    expect(HEADER_FORMAT_FIELD.data.map((item) => item.value)).toContain(
      HEADER_FORMAT_FIELD.default,
    )
  })

  it('refuses no headers, a line break, and a $ for Nginx', () => {
    expect(() => formatHeaders([])).toThrow('Choose at least one header.')
    expect(() => formatHeaders([['X-A', 'one\ntwo']])).toThrow('The value of X-A has a line break')
    expect(() => formatHeaders([['X-A', 'one\rtwo']], 'caddy')).toThrow('line break')
    expect(() => formatHeaders([['X-A', 'cost $5']], 'nginx')).toThrow('Nginx reads as the start')
    expect(formatHeaders([['X-A', 'cost $5']], 'apache')).toContain('cost $5')
    expect(() => formatHeaders([])).toThrow(expect.objectContaining({ name: 'ToolError' }))
  })
})

describe('words', () => {
  it('splits on spaces, commas and line breaks', () => {
    expect(words(' a, b\nc  d,,e ')).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(words('  ')).toEqual([])
  })
})

describe('readOrigin', () => {
  it.each([
    ['https://Example.com/', 'https://example.com'],
    ['https://example.com', 'https://example.com'],
    [' http://localhost:3000 ', 'http://localhost:3000'],
    ['https://example.com:443', 'https://example.com'],
    ['http://example.com:8080/', 'http://example.com:8080'],
    ['https://bücher.example', 'https://xn--bcher-kva.example'],
    ['capacitor://LocalHost/', 'capacitor://localhost'],
    ['chrome-extension://abcdefgh', 'chrome-extension://abcdefgh'],
  ])('reads %s', (text, origin) => {
    expect(readOrigin(text)).toBe(origin)
  })

  it.each([
    'example.com',
    'https://example.com/page',
    'https://example.com/?a=1',
    'https://example.com/#top',
    'https://exa mple.com',
    '*',
    'null',
    '',
    'https://',
    'https://exa%mple.com',
    'https://[::1',
  ])('gives null for %j', (text) => {
    expect(readOrigin(text)).toBeNull()
  })
})
