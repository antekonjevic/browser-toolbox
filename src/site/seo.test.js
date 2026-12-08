import { describe, expect, it } from 'vitest'
import { pageMeta, siteJsonLd, toolJsonLd } from './seo.js'

const find = (tags, key, value) => tags.find((tag) => tag[key] === value)

describe('pageMeta', () => {
  const page = {
    title: 'Base64 encode',
    description: 'Encode text to Base64.',
    path: '/base64-encode/',
  }

  it('sets title, description, canonical URL and Open Graph tags', () => {
    const tags = pageMeta(page, true)
    expect(tags[0]).toEqual({ title: 'Base64 encode | Toolbox' })
    expect(find(tags, 'name', 'description').content).toBe('Encode text to Base64.')
    expect(find(tags, 'rel', 'canonical')).toEqual({
      tagName: 'link',
      rel: 'canonical',
      href: 'https://toolbox.konjevicante.com/base64-encode/',
    })
    expect(find(tags, 'property', 'og:url').content).toBe(
      'https://toolbox.konjevicante.com/base64-encode/',
    )
    expect(find(tags, 'property', 'og:image').content).toBe(
      'https://toolbox.konjevicante.com/og-image.png',
    )
    expect(find(tags, 'name', 'twitter:card').content).toBe('summary_large_image')
  })

  it('is indexable once launched', () => {
    expect(find(pageMeta(page, true), 'name', 'robots')).toBeUndefined()
  })

  it('is noindex before launch', () => {
    expect(find(pageMeta(page, false), 'name', 'robots').content).toBe('noindex')
  })

  it('is noindex when asked, even after launch', () => {
    expect(find(pageMeta({ ...page, noindex: true }, true), 'name', 'robots').content).toBe(
      'noindex',
    )
  })

  it('has no canonical URL without a path, and adds structured data when given', () => {
    const tags = pageMeta({ description: 'Not found.', jsonLd: { a: 1 } }, true)
    expect(tags[0]).toEqual({ title: 'Toolbox' })
    expect(find(tags, 'rel', 'canonical')).toBeUndefined()
    expect(tags.at(-1)).toEqual({ 'script:ld+json': { a: 1 } })
  })
})

describe('structured data', () => {
  it('describes a tool as a free web application', () => {
    const data = toolJsonLd({ title: 'Base64 encode', description: 'D' }, '/base64-encode/')
    expect(data).toMatchObject({
      '@type': 'WebApplication',
      name: 'Base64 encode',
      url: 'https://toolbox.konjevicante.com/base64-encode/',
      isAccessibleForFree: true,
    })
  })

  it('describes the site', () => {
    expect(siteJsonLd('D')).toMatchObject({
      '@type': 'WebSite',
      name: 'Toolbox',
      url: 'https://toolbox.konjevicante.com/',
    })
  })
})
