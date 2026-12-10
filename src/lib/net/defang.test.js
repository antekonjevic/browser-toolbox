import { describe, expect, it } from 'vitest'
import { defang, refang } from './defang.js'

describe('defang', () => {
  it.each([
    ['https://evil.example.com/path?q=1', 'hxxps://evil[.]example[.]com/path?q=1'],
    ['http://192.0.2.7:8080/a.b', 'hxxp://192[.]0[.]2[.]7:8080/a.b'],
    ['FTP://files.example.com', 'FXP://files[.]example[.]com'],
    ['ftps://files.example.com/x', 'fxps://files[.]example[.]com/x'],
    [
      'Seen at evil.example.com and 198.51.100.4.',
      'Seen at evil[.]example[.]com and 198[.]51[.]100[.]4.',
    ],
    ['Mail phish@evil.example.com now', 'Mail phish[@]evil[.]example[.]com now'],
    ['See https://example.com/a.html, then stop.', 'See hxxps://example[.]com/a.html, then stop.'],
    ['(https://example.com/page)', '(hxxps://example[.]com/page)'],
    ['version 1.2 of file.txt', 'version 1.2 of file[.]txt'],
    ['no addresses here', 'no addresses here'],
    ['', ''],
  ])('defangs %s', (text, expected) => {
    expect(defang(text)).toBe(expected)
  })

  it('can break the colon, and leave email addresses alone', () => {
    expect(defang('https://example.com', { colon: true })).toBe('hxxps[://]example[.]com')
    expect(defang('ada@example.com', { emails: false })).toBe('ada@example.com')
  })

  it('stays fast on a very long word', () => {
    const long = `${'a'.repeat(100_000)}.${'b'.repeat(100_000)}`
    const start = performance.now()
    defang(long)
    expect(performance.now() - start).toBeLessThan(1000)
  })

  it('stays fast on a very long run of letters and dots that is no address', () => {
    const start = performance.now()
    expect(defang('a.'.repeat(50_000))).toBe('a.'.repeat(50_000))
    expect(defang(`${'a.b+'.repeat(25_000)}`)).toBe('a.b+'.repeat(25_000))
    expect(performance.now() - start).toBeLessThan(1000)
  })

  it('still defangs the longest names the standards allow', () => {
    const label = 'a'.repeat(63)
    expect(defang(`${label}.${label}.example.com`)).toBe(`${label}[.]${label}[.]example[.]com`)
    const user = 'u'.repeat(64)
    expect(defang(`${user}@example.com`)).toBe(`${user}[@]example[.]com`)
  })
})

describe('refang', () => {
  it.each([
    ['hxxps://evil[.]example[.]com/path', 'https://evil.example.com/path'],
    ['hxxp[://]192[.]0[.]2[.]7', 'http://192.0.2.7'],
    ['hxxp[:]//example(.)com', 'http://example.com'],
    ['HXXPS://EXAMPLE[.]COM', 'HTTPS://EXAMPLE.COM'],
    ['fxp://files{.}example[dot]com', 'ftp://files.example.com'],
    ['phish[@]evil[.]example[.]com', 'phish@evil.example.com'],
    ['phish[at]evil(dot)example\\.com', 'phish@evil.example.com'],
    ['phish(at)evil.example.com, phish(@)b.example', 'phish@evil.example.com, phish@b.example'],
    ['192[.]0[.]2[.]7[:]8080', '192.0.2.7:8080'],
    ['nothing to do', 'nothing to do'],
  ])('refangs %s', (text, expected) => {
    expect(refang(text)).toBe(expected)
  })

  it('undoes defang', () => {
    const text = 'Go to https://a.example.com/x?y=1 or mail ada@b.example.org from 203.0.113.9.'
    expect(refang(defang(text))).toBe(text)
    expect(refang(defang(text, { colon: true }))).toBe(text)
  })
})
