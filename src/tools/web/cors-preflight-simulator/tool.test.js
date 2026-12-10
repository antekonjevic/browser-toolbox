import { describe, expect, it } from 'vitest'
import { defaultValues } from '#toolkit/fields.js'
import { build, fields } from './tool.js'

const run = (values) => build({ ...defaultValues(fields), ...values })
const ORIGIN = 'Access-Control-Allow-Origin: https://app.example.com'
const RESPONSE = fields.find((field) => field.id === 'response').default

describe('CORS preflight simulator', () => {
  it.each([
    ['GET', '', false],
    ['HEAD', 'Accept: text/html', false],
    ['POST', 'Content-Type: multipart/form-data; boundary=x', false],
    ['POST', 'content-type: APPLICATION/X-WWW-FORM-URLENCODED', false],
    ['GET', 'Accept-Language: en-GB,en;q=0.8\nContent-Language: de', false],
    ['GET', 'Range: bytes=0-1023', false],
    ['GET', 'Range: bytes=-500', true],
    ['GET', 'Accept-Language: en_GB', true],
    ['GET', 'Accept: text/html (old)', true],
    ['POST', 'Content-Type: text/plain; note="x"', true],
    ['POST', 'Content-Type: text/xml', true],
    ['POST', 'Content-Type', true],
    ['GET', `Accept: ${'a'.repeat(129)}`, true],
    ['GET', 'X-Api-Key: 1', true],
    ['GET', `Accept: text/html,${String.fromCharCode(9)}text/plain`, false],
    ['GET', `Accept: text/html${String.fromCharCode(1)}`, true],
    ['GET', `Accept: text/html${String.fromCharCode(127)}x`, true],
    ['GET', 'Accept: text/[html]', true],
    ['GET', 'Accept: a\\b', true],
    ['PUT', '', true],
    ['PATCH', '', true],
  ])('%s with %j: preflight %s', (method, headers, preflight) => {
    expect(run({ method, headers }).preflight).toBe(preflight ? 'Sent' : 'Not sent')
  })

  it('asks first when the simple headers together are too long', () => {
    const long = 'a'.repeat(120)
    const headers = Array.from({ length: 9 }, () => `Accept: ${long}`).join('\n')
    const result = run({ method: 'GET', headers })
    expect(result.preflight).toBe('Sent')
    expect(result.text).toContain('Access-Control-Request-Headers: accept')
    expect(run({ method: 'GET', headers: `Accept: ${long}` }).preflight).toBe('Not sent')
  })

  it.each([
    [`${ORIGIN}\n${ORIGIN}`, 'names more than one origin'],
    ['Access-Control-Allow-Origin: https://app.example.com, https://b.example', 'more than one'],
    ['Access-Control-Allow-Origin: https://other.example', 'not the page’s origin https://app'],
    [
      'Access-Control-Allow-Origin: https://APP.example.com/',
      'It has to match letter for letter: lower case, and no slash at the end.',
    ],
    ['Access-Control-Allow-Origin: null', 'Access-Control-Allow-Origin is null, not'],
  ])('refuses the origin of %j', (response, why) => {
    const result = run({ method: 'GET', headers: '', response })
    expect(result.verdict).toBe('Blocked')
    expect(result.why).toContain(why)
  })

  it('wants the exact origin and the credentials header for cookies', () => {
    const cookies = (response) => run({ method: 'GET', headers: '', credentials: true, response })
    expect(cookies('Access-Control-Allow-Origin: *').why).toContain(
      'Access-Control-Allow-Origin is *, and a request with cookies needs the exact origin, https://app.example.com.',
    )
    expect(cookies(ORIGIN).why).toContain('also needs Access-Control-Allow-Credentials: true')
    expect(cookies(`${ORIGIN}\nAccess-Control-Allow-Credentials: True`).verdict).toBe('Blocked')
    expect(cookies(`${ORIGIN}\nAccess-Control-Allow-Credentials: true`).verdict).toBe('Allowed')
  })

  it('checks the method against the answer to the preflight', () => {
    const put = (methods, credentials = false) =>
      run({
        method: 'PUT',
        headers: '',
        credentials,
        response: `${ORIGIN}\nAccess-Control-Allow-Credentials: true\n${methods}`,
      })
    expect(put('Access-Control-Allow-Methods: GET, PUT').verdict).toBe('Allowed')
    expect(
      put('Access-Control-Allow-Methods: GET\nAccess-Control-Allow-Methods: PUT').verdict,
    ).toBe('Allowed')
    expect(put('Access-Control-Allow-Methods: *').verdict).toBe('Allowed')
    expect(put('Access-Control-Allow-Methods: put').why).toContain(
      'Access-Control-Allow-Methods does not list PUT. The real request is never sent.',
    )
    expect(put('').verdict).toBe('Blocked')
    expect(put('Access-Control-Allow-Methods: *', true).why).toContain(
      'does not list PUT. The * there does not count for a request with cookies.',
    )
    expect(put('').text).toBe(
      'OPTIONS /items HTTP/1.1\nHost: api.example.com\nOrigin: https://app.example.com\nAccess-Control-Request-Method: PUT',
    )
  })

  it('checks the headers against the answer to the preflight', () => {
    const send = (headers, allowed, credentials = false) =>
      run({
        method: 'GET',
        headers,
        credentials,
        response: `${ORIGIN}\nAccess-Control-Allow-Credentials: true\nAccess-Control-Allow-Headers: ${allowed}`,
      })
    expect(send('X-Api-Key: 1', 'x-api-key').verdict).toBe('Allowed')
    expect(send('X-Api-Key: 1\nX-Trace: 2', 'X-API-KEY, X-Trace').verdict).toBe('Allowed')
    expect(send('X-Api-Key: 1', '*').verdict).toBe('Allowed')
    expect(send('X-Api-Key: 1\nX-Trace: 2', 'Content-Type').why).toContain(
      'Access-Control-Allow-Headers does not list X-Api-Key and X-Trace. The real request',
    )
    expect(send('X-Api-Key: 1', '*', true).why).toContain(
      'does not list X-Api-Key. The * there does not count for a request with cookies.',
    )
    const star = send('Authorization: Bearer x\nX-Api-Key: 1', '*')
    // Tried in Chromium, Firefox and WebKit: all three let it through.
    expect(star.verdict).toBe('Allowed, against the standard')
    expect(star.why).toContain(
      'by the standard its * never stands for that header. Chrome, Firefox and Safari let the request through all the same. Name Authorization in the header and it holds whatever a browser does. The browser remembers the answer for 5 seconds. Then the real request goes out. The script can read the answer',
    )
    const lost = run({
      headers: 'Authorization: Bearer x',
      response: 'Access-Control-Allow-Origin: *\nAccess-Control-Allow-Headers: *',
      actual: 'Content-Type: text/html',
    })
    expect(lost.verdict).toBe('Blocked')
    expect(lost.why).toMatch(
      /Then the real request goes out\. Its answer is checked as well, and fails: The response has no Access-Control-Allow-Origin header\. The server has carried the request out by then; the browser only keeps the answer from the script\.$/,
    )
    expect(send('Authorization: Bearer x', '*', true).verdict).toBe('Blocked')
    expect(send('Authorization: Bearer x', '*, Authorization').verdict).toBe('Allowed')
  })

  it('says how long the preflight answer is remembered', () => {
    const age = (line) => run({ response: `${RESPONSE}\n${line}` }).why
    expect(age('Access-Control-Max-Age: 600')).toContain('remembers that for 600 seconds')
    expect(age('Access-Control-Max-Age: soon')).toContain('remembers that for 5 seconds')
  })

  it('lets an https page call http on the same machine, and an http page call http', () => {
    const response = 'Access-Control-Allow-Origin: *'
    const get = (origin, url) => run({ origin, url, method: 'GET', headers: '', response })
    for (const host of ['localhost:8080', 'api.localhost', '127.0.0.1:3000', '[::1]']) {
      expect(get('https://app.example.com', `http://${host}/x`).verdict).toBe('Allowed')
    }
    expect(get('http://app.example.com', 'http://api.example.com/x').verdict).toBe('Allowed')
    expect(get('https://app.example.com', 'http://localhost.example.com/x').verdict).toBe('Blocked')
  })

  it('leaves the Origin header out of a same-origin GET', () => {
    const same = (method) => run({ url: 'https://app.example.com/a', method, headers: '' }).text
    expect(same('GET')).toBe('GET /a HTTP/1.1\nHost: app.example.com')
    expect(same('HEAD')).toBe('HEAD /a HTTP/1.1\nHost: app.example.com')
    expect(same('POST')).toContain('Origin: https://app.example.com')
  })

  it('names the header a script cannot set', () => {
    expect(() => run({ headers: 'Cookie: a=1' })).toThrow(
      'A script cannot set the Cookie header: the browser writes it itself. Leave it out, and switch on cookies instead.',
    )
    expect(() => run({ headers: 'Proxy-Authorization: x' })).toThrow(
      'the browser writes it itself. Leave it out.',
    )
  })
})
