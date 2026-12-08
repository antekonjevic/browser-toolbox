import { describe, expect, it } from 'vitest'
import { SITE_URL, pageTitle } from './config.js'

describe('pageTitle', () => {
  it('appends the site name to a tool title', () => {
    expect(pageTitle('Base64 encode')).toBe('Base64 encode | Toolbox')
  })

  it('returns the site name alone when there is no title', () => {
    expect(pageTitle()).toBe('Toolbox')
  })
})

describe('SITE_URL', () => {
  it('is an https origin without a trailing slash', () => {
    const url = new URL(SITE_URL)
    expect(url.protocol).toBe('https:')
    expect(url.origin).toBe(SITE_URL)
  })
})
