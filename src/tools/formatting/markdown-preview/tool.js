// Markdown to safe HTML for the preview: marked writes the HTML, DOMPurify
// removes scripts and event handlers, and pictures from other sites are
// replaced with their description, as the site's security policy would
// block them anyway.
import DOMPurify from 'dompurify'
import { marked } from 'marked'

const LOCAL = /^(data:|blob:)/i

export function renderMarkdown(text) {
  // Without a DOM, DOMPurify returns its input as it is; never show that.
  if (!DOMPurify.isSupported || text.trim() === '') return ''
  const html = marked.parse(text, { async: false, gfm: true })
  const fragment = DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true })
  for (const image of fragment.querySelectorAll('img')) {
    if (LOCAL.test(image.getAttribute('src') ?? '')) continue
    const note = document.createElement('span')
    note.dataset.blockedImage = ''
    const alt = image.getAttribute('alt')
    note.textContent = `[Image${alt ? `: ${alt}` : ''}, not loaded: it is on another site]`
    image.replaceWith(note)
  }
  for (const link of fragment.querySelectorAll('a[href]')) {
    // Links open in a new tab, so the text being edited stays put.
    if (!link.getAttribute('href').startsWith('#')) {
      link.setAttribute('target', '_blank')
      link.setAttribute('rel', 'noopener noreferrer')
    }
  }
  // Task list boxes are read-only marks; screen readers need them named.
  for (const checkbox of fragment.querySelectorAll('input[type="checkbox"]')) {
    checkbox.setAttribute('aria-label', checkbox.hasAttribute('checked') ? 'Done' : 'Not done')
  }
  const box = document.createElement('div')
  box.append(fragment)
  return box.innerHTML.trim()
}

export const SAMPLE = `# Release notes

Version **2.1** adds *dark mode* and fixes ~~two~~ three bugs.

- [x] Dark mode
- [ ] Offline sync

| Platform | Status |
| -------- | ------ |
| Web      | Done   |
| Mobile   | Soon   |

\`\`\`js
console.log('hello')
\`\`\`

> Read the [full changelog](https://example.com/changelog).
`
