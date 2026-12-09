import { describe, expect, it } from 'vitest'
import { parseCurl } from './curl.js'

const base = {
  headers: [],
  form: null,
  auth: null,
  insecure: false,
  timeout: null,
  data: null,
  notes: [],
}

describe('parseCurl', () => {
  it('reads a plain GET', () => {
    expect(parseCurl('curl https://example.com/api')).toEqual({
      ...base,
      url: 'https://example.com/api',
      method: 'GET',
    })
    // Like curl, an address without a scheme is http.
    expect(parseCurl('curl example.com').url).toBe('http://example.com')
    expect(parseCurl('  $ curl --url https://example.com').url).toBe('https://example.com')
  })

  it('finds curl behind sudo, variables, a path and a pipe', () => {
    expect(parseCurl('sudo TOKEN=abc /usr/bin/curl -s https://example.com | jq .').url).toBe(
      'https://example.com',
    )
    expect(parseCurl('C:\\tools\\curl.exe https://example.com').url).toBe('https://example.com')
    expect(parseCurl('cd /tmp && curl https://example.com').url).toBe('https://example.com')
  })

  it('reads the method, headers and a JSON body', () => {
    const request = parseCurl(
      `curl -X post https://api.example.com/users \\\n  -H 'Content-Type: application/json' \\\n  -H "X-Empty;" -H 'X-Removed:' -H 'Accept:  text/plain ' \\\n  -d '{"name": "Ada"}'`,
    )
    expect(request).toMatchObject({
      method: 'POST',
      url: 'https://api.example.com/users',
      headers: [
        ['Content-Type', 'application/json'],
        ['X-Empty', ''],
        ['Accept', 'text/plain'],
      ],
      data: '{"name": "Ada"}',
    })
  })

  it('posts data as a form unless told otherwise, and joins several -d', () => {
    expect(parseCurl('curl https://example.com -d a=1 --data b=2 --data-raw @c')).toMatchObject({
      method: 'POST',
      data: 'a=1&b=2&@c',
      headers: [['Content-Type', 'application/x-www-form-urlencoded']],
    })
    expect(
      parseCurl("curl https://example.com -d a=1 -H 'content-type: text/plain'").headers,
    ).toEqual([['content-type', 'text/plain']])
  })

  it('encodes --data-urlencode the way curl does', () => {
    const request = parseCurl(
      "curl https://example.com --data-urlencode 'q=two words&more' --data-urlencode 'plain text' --data-urlencode '=a b' --data-urlencode name@file.txt --data-urlencode @other.txt",
    )
    expect(request.data).toBe(
      'q=two+words%26more&plain+text&a+b&name=<contents of file.txt>&<contents of other.txt>',
    )
    // Only letters, digits and - . _ ~ stay as they are.
    expect(parseCurl(`curl https://example.com --data-urlencode "q=a-b.c_d~e!'()*+/"`).data).toBe(
      'q=a-b.c_d~e%21%27%28%29%2A%2B%2F',
    )
    expect(request.notes).toEqual([
      'Part of the body comes from the file file.txt: put its contents, URL-encoded, in its place.',
      'Part of the body comes from the file other.txt: put its contents, URL-encoded, in its place.',
    ])
  })

  it('notes a body that comes from a file', () => {
    expect(parseCurl('curl https://example.com --data-binary @body.json')).toMatchObject({
      data: '<contents of body.json>',
      notes: ['The body comes from the file body.json: put its contents in its place.'],
    })
  })

  it('sets the JSON headers for --json, unless they are given', () => {
    expect(parseCurl(`curl --json '{"a":1}' https://example.com`)).toMatchObject({
      method: 'POST',
      data: '{"a":1}',
      headers: [
        ['Content-Type', 'application/json'],
        ['Accept', 'application/json'],
      ],
    })
    expect(
      parseCurl(
        `curl --json '{}' -H 'Content-Type: application/x+json' -H 'Accept: */*' https://example.com`,
      ).headers,
    ).toEqual([
      ['Content-Type', 'application/x+json'],
      ['Accept', '*/*'],
    ])
  })

  it('moves the data into the address with -G', () => {
    expect(parseCurl('curl -G https://example.com/search -d q=tea -d page=2')).toMatchObject({
      method: 'GET',
      url: 'https://example.com/search?q=tea&page=2',
      data: null,
      headers: [],
    })
    expect(parseCurl('curl --get "https://example.com/search?lang=en" -d q=tea').url).toBe(
      'https://example.com/search?lang=en&q=tea',
    )
  })

  it('reads multipart form fields and files', () => {
    expect(
      parseCurl(
        "curl https://example.com/upload -F 'name=Ada' -F 'photo=@me.png;type=image/png' --form 'notes=<notes.txt' --form-string 'literal=@not-a-file' -F flag",
      ),
    ).toMatchObject({
      method: 'POST',
      data: null,
      form: [
        { name: 'name', value: 'Ada' },
        { name: 'photo', file: 'me.png' },
        { name: 'notes', file: 'notes.txt' },
        { name: 'literal', value: '@not-a-file' },
        { name: 'flag', value: '' },
      ],
    })
    // curl refuses -F together with -d.
    const both = parseCurl('curl https://example.com -F a=1 -d b=2')
    expect(both).toMatchObject({ data: null, headers: [] })
    expect(both.notes[0]).toMatch(/both form fields \(-F\) and data \(-d\)/)
  })

  it('reads sign-in, cookies and the other headers curl has options for', () => {
    expect(
      parseCurl(
        "curl -u ada:s3:cret -A 'MyApp/1.0' -e https://ref.example.com -b 'sid=abc; theme=dark' -r 0-499 --oauth2-bearer tok123 https://example.com",
      ),
    ).toMatchObject({
      auth: { user: 'ada', password: 's3:cret' },
      headers: [
        ['User-Agent', 'MyApp/1.0'],
        ['Referer', 'https://ref.example.com'],
        ['Cookie', 'sid=abc; theme=dark'],
        ['Range', 'bytes=0-499'],
        ['Authorization', 'Bearer tok123'],
      ],
    })
    expect(parseCurl('curl --user ada https://example.com').auth).toEqual({
      user: 'ada',
      password: '',
    })
    expect(parseCurl('curl -b cookies.txt https://example.com')).toMatchObject({
      headers: [],
      notes: ['Cookies were read from the file cookies.txt.'],
    })
  })

  it('reads switches, joined or apart', () => {
    expect(parseCurl('curl -sSLk -m 2.5 https://example.com')).toMatchObject({
      insecure: true,
      timeout: 2.5,
      notes: [],
    })
    expect(
      parseCurl('curl --insecure --location --max-time 30 --compressed https://example.com'),
    ).toMatchObject({
      insecure: true,
      timeout: 30,
      notes: [],
    })
    expect(parseCurl('curl -m 0 https://example.com').timeout).toBeNull()
    expect(parseCurl('curl -I https://example.com').method).toBe('HEAD')
    expect(parseCurl('curl --head -X GET https://example.com').method).toBe('GET')
    // A value can follow its option at once.
    expect(parseCurl('curl -XPUT -HAccept:text/csv https://example.com')).toMatchObject({
      method: 'PUT',
      headers: [['Accept', 'text/csv']],
    })
  })

  it('leaves out what only changes how curl behaves', () => {
    expect(
      parseCurl(
        'curl -o out.html -w "%{http_code}" --retry 3 --connect-timeout 5 -D - https://example.com',
      ),
    ).toMatchObject({ url: 'https://example.com', notes: [] })
  })

  it('says what it could not carry over', () => {
    expect(
      parseCurl(
        'curl -x http://proxy:8080 --cert client.pem --frobnicate -Q https://a.example https://b.example',
      ).notes,
    ).toEqual([
      '-x http://proxy:8080 is not carried over.',
      '--cert client.pem is not carried over.',
      '--frobnicate is not an option this tool knows; it was left out.',
      '-Q is not an option this tool knows; it was left out.',
      'Only the first of the 2 addresses is used; curl would fetch them all.',
    ])
  })

  it('takes everything after -- and a lone - as addresses', () => {
    expect(parseCurl('curl -s -- https://example.com').url).toBe('https://example.com')
  })

  it('reads an option at the very end as having an empty value', () => {
    expect(parseCurl('curl https://example.com -H').headers).toEqual([])
    expect(parseCurl('curl https://example.com --header').headers).toEqual([])
    expect(parseCurl('curl https://example.com -d')).toMatchObject({ method: 'POST', data: '' })
  })

  it.each([
    ['', 'Paste a command that starts with curl.'],
    ['wget https://example.com', 'Paste a command that starts with curl.'],
    ['FOO=bar', 'Paste a command that starts with curl.'],
    ['curl', 'This curl command has no address to fetch.'],
    ['curl -s -L', 'This curl command has no address to fetch.'],
  ])('refuses "%s"', (command, message) => {
    expect(() => parseCurl(command)).toThrow(message)
  })
})
