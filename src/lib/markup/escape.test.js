import { describe, expect, it } from 'vitest'
import { escapeHtml, escapeXml } from './escape.js'

describe('escaping', () => {
  it('escapes what HTML needs', () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry's&lt;/a&gt;",
    )
    expect(escapeHtml(42)).toBe('42')
  })

  it('escapes apostrophes too for XML', () => {
    expect(escapeXml(`<a title='y'>&"</a>`)).toBe(
      '&lt;a title=&#39;y&#39;&gt;&amp;&quot;&lt;/a&gt;',
    )
  })
})
