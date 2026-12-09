import { describe, expect, it } from 'vitest'
import { readWebUrl } from './urls.js'

describe('readWebUrl', () => {
  it('reads http and https addresses', () => {
    expect(readWebUrl('https://example.com/a?b=1#c').href).toBe('https://example.com/a?b=1#c')
    expect(readWebUrl(' http://example.com ').href).toBe('http://example.com/')
  })

  it('adds https:// to a host name when asked to', () => {
    const options = { addScheme: true }
    expect(readWebUrl('example.com/pricing', 'x', options).href).toBe('https://example.com/pricing')
    expect(readWebUrl('example.com:8080/x', 'x', options).href).toBe('https://example.com:8080/x')
    expect(() => readWebUrl('/pricing', 'x', options)).toThrow('not a full web address')
    expect(() => readWebUrl('two words', 'x', options)).toThrow('not a full web address')
    expect(() => readWebUrl('localhost', 'x', options)).toThrow('not a full web address')
  })

  it.each([
    '',
    'example.com',
    '/cover.png',
    'mailto:a@example.com',
    'ftp://example.com',
    'https://',
    'https://localhost',
  ])('refuses %j, naming the field', (text) => {
    expect(() => readWebUrl(text, 'The image address')).toThrow(
      'The image address is not a full web address. It looks like https://example.com/page.',
    )
    expect(() => readWebUrl(text)).toThrow(/^The address is not/)
  })
})
