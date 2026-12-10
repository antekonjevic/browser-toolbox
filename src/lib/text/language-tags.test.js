import { describe, expect, it } from 'vitest'
import { LANGUAGES, REGIONS, readLanguageTag } from './language-tags.js'

describe('readLanguageTag', () => {
  it.each([
    ['en', 'en'],
    [' EN ', 'en'],
    ['en-gb', 'en-GB'],
    ['EN_us', 'en-US'],
    ['zh-hant', 'zh-Hant'],
    ['ZH-HANS-cn', 'zh-Hans-CN'],
    ['sr_latn_rs', 'sr-Latn-RS'],
    ['pt-BR', 'pt-BR'],
  ])('reads %s as %s', (text, tag) => {
    expect(readLanguageTag(text)).toBe(tag)
  })

  it.each([
    ['', '“” is not a language code. Write a language such as en'],
    ['en-', 'is not a language code'],
    ['en GB', 'is not a language code'],
    ['en-GB-oed', 'is not a language code'],
    ['english', '“english” is not a two-letter language code (ISO 639-1).'],
    ['fil', '“fil” is not a two-letter language code (ISO 639-1).'],
    ['xx', '“xx” is not a two-letter language code (ISO 639-1).'],
    ['JP', '“JP” is not a two-letter language code (ISO 639-1). Did you mean “ja”?'],
    ['cz-CZ', 'Did you mean “cs”?'],
    ['en-UK', '“UK” is not a two-letter country code (ISO 3166-1). Did you mean “GB”?'],
    ['en-eu', '“eu” is not a two-letter country code (ISO 3166-1).'],
    ['es-419', '“419” is not a two-letter country code (ISO 3166-1).'],
  ])('refuses %j', (text, message) => {
    expect(() => readLanguageTag(text)).toThrow(message)
    expect(() => readLanguageTag(text)).toThrow(expect.objectContaining({ name: 'ToolError' }))
  })

  it('knows every code the runtime has a name for, apart from the withdrawn ones', () => {
    const languages = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'none' })
    const regions = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' })
    expect(LANGUAGES.size).toBe(183)
    expect(REGIONS.size).toBe(249)
    for (const code of LANGUAGES) expect(languages.of(code), code).toBeDefined()
    for (const code of REGIONS) expect(regions.of(code), code).toBeDefined()
  })
})
