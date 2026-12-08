import { describe, expect, it } from 'vitest'
import { addPolicy, buildPolicy, scriptHash } from './csp.js'

const page = (head = '', body = '') =>
  `<!DOCTYPE html><html lang="en"><head>${head}</head><body>${body}</body></html>`

describe('scriptHash', () => {
  it('hashes the exact script text as SHA-256 in Base64', () => {
    // echo -n "alert(1)" | openssl dgst -sha256 -binary | base64
    expect(scriptHash('alert(1)')).toBe("'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='")
  })
})

describe('buildPolicy', () => {
  it('blocks everything by default and allows only this site for requests', () => {
    const policy = buildPolicy(page())
    expect(policy).toContain("default-src 'none'")
    expect(policy).toContain("connect-src 'self'")
    expect(policy).toContain("form-action 'none'")
    expect(policy).not.toContain('frame-ancestors')
  })

  it('allows each inline script by hash, once, and ignores external scripts', () => {
    const html = page(
      '<script>a()</script><script type="module">b()</script>',
      '<script>a()</script><script src="/assets/x.js"></script>',
    )
    const scriptSrc = buildPolicy(html)
      .split('; ')
      .find((d) => d.startsWith('script-src'))
    expect(scriptSrc).toBe(`script-src 'self' ${scriptHash('a()')} ${scriptHash('b()')}`)
  })
})

describe('addPolicy', () => {
  it('inserts the policy as the first element of <head>', () => {
    const html = addPolicy(page('<meta charSet="utf-8"/>'))
    expect(html).toMatch(
      /<head><meta http-equiv="Content-Security-Policy" content="[^"]+"\/><meta charSet/,
    )
  })

  it('refuses a page without <head>', () => {
    expect(() => addPolicy('<html><body></body></html>')).toThrow('no <head>')
  })

  it('refuses to add a second policy', () => {
    expect(() => addPolicy(addPolicy(page()))).toThrow('already has')
  })
})
