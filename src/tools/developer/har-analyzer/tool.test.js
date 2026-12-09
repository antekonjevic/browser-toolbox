import { describe, expect, it } from 'vitest'
import { SAMPLE_HAR } from './har-fixture.js'
import { MAX_SIZE, analyzeFile, analyzeHar, formatTime, outputs } from './tool.js'

const analyze = (har) => analyzeHar(JSON.stringify(har))
const table = (result, id) => result.tables.find((item) => item.id === id)
const entry = (more = {}) => ({
  startedDateTime: '2026-03-01T10:00:00.000Z',
  time: 10,
  request: { method: 'GET', url: 'https://example.com/a' },
  response: { status: 200, content: { size: 100, mimeType: 'text/html' }, bodySize: -1 },
  ...more,
})
const withEntries = (...entries) => ({ log: { entries } })

describe('HAR analyzer', () => {
  it('sums up the sample', () => {
    const result = analyze(SAMPLE_HAR)
    expect(result).toMatchObject({
      requests: 7,
      transferred: '741.2 KB',
      duration: '2.54 s',
      failed: 2,
      domains: 3,
      loaded: '1.38 s',
      note: '2 of these requests carry cookies, an Authorization header or an API key. Remove them before you share this file.',
    })
    for (const { id } of outputs) expect(result).toHaveProperty(id)
    expect(result.tables.map(({ id }) => id)).toEqual([
      'failed',
      'slowest',
      'largest',
      'kinds',
      'domains',
    ])
    expect(table(result, 'failed').rows).toEqual([
      ['45 ms', '404', '512 bytes', 'GET https://shop.example.com/favicon.ico'],
      ['30 ms', 'none', '0 bytes', 'POST https://stats.example.org/collect'],
    ])
    expect(table(result, 'slowest').rows[0]).toEqual([
      '2.14 s',
      '200',
      '50 KB',
      'GET https://shop.example.com/api/products?page=1',
    ])
    expect(table(result, 'largest').rows[0][3]).toBe('GET https://cdn.example.net/hero.webp')
    expect(table(result, 'kinds').rows).toEqual([
      ['Images', '1', '402.3 KB', '310 ms'],
      ['Scripts', '1', '242.2 KB', '95 ms'],
      ['Data (fetch and XHR)', '1', '50 KB', '2.14 s'],
      ['Style sheets', '1', '31.3 KB', '60 ms'],
      ['Documents', '1', '14.9 KB', '180 ms'],
      ['Other', '2', '512 bytes', '75 ms'],
    ])
    expect(table(result, 'domains').rows[0]).toEqual(['cdn.example.net', '3', '675.8 KB', '465 ms'])
  })

  it('reads files from tools that say less than a browser does', () => {
    const result = analyze(
      withEntries(
        // No transfer size: the content counts when the body size is unknown.
        entry(),
        entry({
          response: {
            status: 200,
            headersSize: 150,
            bodySize: 850,
            content: { mimeType: 'font/woff2' },
          },
        }),
        entry({
          response: {
            status: 301,
            headersSize: -1,
            bodySize: 0,
            content: { mimeType: 'video/mp4' },
          },
        }),
        entry({
          response: { status: 200, bodySize: -1, content: { mimeType: 'application/pdf' } },
        }),
        entry({
          request: { url: '/relative' },
          response: { headers: [{ name: 'Set-Cookie', value: 'a=b' }] },
        }),
        entry({ startedDateTime: 'not a date', time: -1, request: {}, response: undefined }),
        null,
      ),
    )
    expect(result).toMatchObject({
      requests: 7,
      transferred: '1.1 KB',
      failed: 3,
      domains: 1,
      loaded: null,
    })
    expect(result.note).toMatch(/^1 of these requests/)
    expect(table(result, 'kinds').rows.map(([kind, count]) => [kind, count])).toEqual([
      ['Fonts', '1'],
      ['Documents', '1'],
      ['Other', '4'],
      ['Media', '1'],
    ])
    expect(table(result, 'domains').rows.at(-1)[0]).toBe('(no address)')
    expect(table(result, 'failed').rows.at(-1)).toEqual(['0 ms', 'none', '0 bytes', 'GET '])
  })

  it('leaves out what a file does not say', () => {
    const result = analyze(withEntries(entry({ startedDateTime: undefined })))
    expect(result).toMatchObject({ duration: null, failed: 0, note: null })
    expect(result.tables.map(({ id }) => id)).toEqual(['slowest', 'largest', 'kinds', 'domains'])
  })

  it('shortens a very long address', () => {
    const url = `https://example.com/${'a'.repeat(200)}`
    const result = analyze(withEntries(entry({ request: { method: 'GET', url } })))
    expect(table(result, 'slowest').rows[0][3]).toBe(`GET ${url.slice(0, 107)}…`)
  })

  it.each([
    ['not json', /not JSON/],
    ['{"log": {}}', /no log\.entries list/],
    ['[]', /no log\.entries list/],
    ['null', /no log\.entries list/],
    ['{"log": {"entries": []}}', /holds no requests/],
  ])('refuses %s', (text, message) => {
    expect(() => analyzeHar(text)).toThrow(message)
  })

  it('writes times in the unit that fits', () => {
    expect(formatTime(0)).toBe('0 ms')
    expect(formatTime(85.4)).toBe('85 ms')
    expect(formatTime(1240)).toBe('1.24 s')
    expect(formatTime(125_400)).toBe('2 min 5 s')
  })

  it('reads a file, and refuses one that is too large', async () => {
    const file = new File([JSON.stringify(SAMPLE_HAR)], 'shop.har')
    expect(await analyzeFile(file)).toMatchObject({ name: 'shop.har', requests: 7 })
    await expect(analyzeFile({ name: 'huge.har', size: MAX_SIZE + 1 })).rejects.toThrow(
      'This file is 100 MB; the limit is 100 MB.',
    )
  })
})
