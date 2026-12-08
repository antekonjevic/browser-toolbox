import { describe, expect, it } from 'vitest'
import { decodeEntities, encodeEntities } from './html-entities.js'
import { ENTITIES } from './html-entity-names.js'

describe('encodeEntities', () => {
  it('escapes the five special characters', () => {
    expect(encodeEntities(`<a href="x">Tom & Jerry's</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;',
    )
  })

  it('can also escape everything beyond ASCII', () => {
    expect(encodeEntities('café 👍 <', { nonAscii: true })).toBe('caf&#xe9; &#x1f44d; &lt;')
    expect(encodeEntities('café')).toBe('café')
  })
})

describe('decodeEntities', () => {
  it('decodes named, decimal and hex references', () => {
    expect(decodeEntities('&lt;p&gt; caf&eacute; &#233; &#xE9; &#x1F44D; &apos;&euro;')).toBe(
      "<p> café é é 👍 '€",
    )
  })

  it('leaves unknown names and loose ampersands alone', () => {
    expect(decodeEntities('&nosuch; & &amp')).toBe('&nosuch; & &amp')
  })

  it('replaces numbers that are not characters, as browsers do', () => {
    expect(decodeEntities('&#0;&#xD800;&#x110000;')).toBe('���')
  })

  it('round-trips', () => {
    const text = `<"&'> é 👍`
    expect(decodeEntities(encodeEntities(text, { nonAscii: true }))).toBe(text)
  })

  it('knows the HTML 4 names', () => {
    expect(ENTITIES.size).toBe(253)
    expect(ENTITIES.get('nbsp')).toBe(' ')
    expect(ENTITIES.get('hearts')).toBe('♥')
  })
})
