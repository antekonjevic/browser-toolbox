// @vitest-environment jsdom
import DOMPurify from 'dompurify'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SAMPLE, renderMarkdown } from './tool.js'

describe('renderMarkdown', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders GitHub-style Markdown', () => {
    const html = renderMarkdown(SAMPLE)
    expect(html).toContain('<h1>Release notes</h1>')
    expect(html).toContain('<del>two</del>')
    expect(html).toContain('<input checked="" disabled="" type="checkbox" aria-label="Done">')
    expect(html).toContain('<input disabled="" type="checkbox" aria-label="Not done">')
    expect(html).toContain('<th>Platform</th>')
    expect(html).toContain('<code class="language-js">')
    expect(html).toContain(
      '<a href="https://example.com/changelog" target="_blank" rel="noopener noreferrer">full changelog</a>',
    )
    expect(renderMarkdown('  \n')).toBe('')
  })

  it('removes scripts and event handlers', () => {
    const html = renderMarkdown(
      '<script>alert(1)</script><img src="data:image/png;base64,AA==" onerror="alert(2)">\n\n[x](javascript:alert(3)) [top](#top) <a href="https://e.com" onclick="alert(4)">e</a>',
    )
    expect(html).not.toMatch(/script|onerror|javascript/)
    expect(html).toContain('<img src="data:image/png;base64,AA==">')
    expect(html).toContain('<a href="#top">top</a>')
    expect(html).toContain('<a>x</a>')
    expect(html).toContain(
      '<a href="https://e.com" target="_blank" rel="noopener noreferrer">e</a>',
    )
  })

  it('replaces pictures from other sites with their description', () => {
    expect(renderMarkdown('![A cat](https://example.com/cat.png) ![](//x.org/y.png)')).toBe(
      '<p><span data-blocked-image="">[Image: A cat, not loaded: it is on another site]</span> ' +
        '<span data-blocked-image="">[Image, not loaded: it is on another site]</span></p>',
    )
    expect(renderMarkdown('<img>')).toContain('[Image, not loaded')
  })

  it('shows nothing where it cannot sanitise', () => {
    vi.spyOn(DOMPurify, 'isSupported', 'get').mockReturnValue(false)
    expect(renderMarkdown('# hi')).toBe('')
  })
})
