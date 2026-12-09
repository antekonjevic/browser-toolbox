import { describe, expect, it } from 'vitest'
import { parseCurl } from '#lib/net/curl.js'
import { toFetch, toGo, toPython } from './http-request.js'

const GET = 'curl https://api.example.com/users'
const JSON_POST = `curl https://api.example.com/users -H 'Content-Type: application/json' -H 'X-Trace-Id: abc' -d '{"name": "Ada", "admin": true, "guest": false, "manager": null, "tags": ["a", "b"], "limits": {"per-day": 5}, "empty": [], "none": {}}'`
const FORM = "curl https://example.com/upload -F 'name=Ada' -F 'photo=@me.png' -u ada:secret"
const lines = (code) => code.split('\n')

describe('toFetch', () => {
  it('writes the shortest call for a plain GET', () => {
    expect(toFetch(parseCurl(GET))).toBe(
      [
        "const response = await fetch('https://api.example.com/users')",
        '',
        'console.log(await response.text())',
      ].join('\n'),
    )
  })

  it('writes a JSON body as an object', () => {
    const code = toFetch(parseCurl(JSON_POST))
    expect(code).toContain("  method: 'POST',")
    expect(code).toContain("    'Content-Type': 'application/json',")
    expect(code).toContain("    'X-Trace-Id': 'abc',")
    expect(code).toContain('  body: JSON.stringify({')
    expect(code).toContain("    name: 'Ada',")
    expect(code).toContain('    admin: true,')
    expect(code).toContain('    manager: null,')
    expect(code).toContain("    tags: ['a', 'b'],")
    expect(code).toContain("      'per-day': 5,")
    expect(code).toContain('    empty: [],')
    expect(code).toContain('    none: {},')
  })

  it('keeps a body that is not JSON as text', () => {
    const code = toFetch(parseCurl("curl https://example.com -d 'a=1&b=it''s' -m 2.5"))
    expect(code).toContain("  body: 'a=1&b=its',")
    expect(code).toContain('  signal: AbortSignal.timeout(2500),')
    // A JSON content type with a body that is not JSON stays text too.
    expect(
      toFetch(
        parseCurl("curl https://example.com -H 'Content-Type: application/json' -d '{broken'"),
      ),
    ).toContain("  body: '{broken',")
  })

  it('builds a form, signs in, and lists what it could not carry over', () => {
    const code = toFetch(parseCurl(`${FORM} -k -x proxy:1`))
    expect(lines(code).slice(0, 2)).toEqual([
      '// -x proxy:1 is not carried over.',
      expect.stringMatching(/^\/\/ .*certificate/),
    ])
    expect(code).toContain('const form = new FormData()')
    expect(code).toContain("form.append('name', 'Ada')")
    expect(code).toMatch(/form\.append\('photo', .*me\.png/)
    expect(code).toContain("    Authorization: 'Basic ' + btoa('ada:secret'),")
    expect(code).toContain('  body: form,')
  })
})

describe('toPython', () => {
  it('writes a plain GET', () => {
    expect(toPython(parseCurl(GET))).toBe(
      [
        'import requests',
        '',
        'response = requests.get("https://api.example.com/users")',
        'print(response.text)',
      ].join('\n'),
    )
  })

  it('writes a JSON body with Python values', () => {
    const code = toPython(parseCurl(JSON_POST))
    expect(code).toContain('response = requests.post(')
    expect(code).toContain('json_data = {')
    expect(code).toContain('    "admin": True,')
    expect(code).toContain('    "guest": False,')
    expect(code).toContain('    "manager": None,')
    expect(code).toContain('    "tags": ["a", "b"],')
    expect(code).toContain('        "per-day": 5,')
    expect(code).toContain('    "empty": [],')
    expect(code).toContain('    "none": {},')
    expect(code).toContain('    "X-Trace-Id": "abc",')
    expect(code).toContain('    headers=headers,')
    expect(code).toContain('    json=json_data,')
  })

  it('writes a JSON body that is a single value', () => {
    const number = toPython(
      parseCurl("curl https://example.com -H 'Content-Type: application/json' -d '42'"),
    )
    expect(number).toContain('json_data = 42')
    const text = toPython(
      parseCurl(`curl https://example.com -H 'Content-Type: application/json' -d '"hi"'`),
    )
    expect(text).toContain('json_data = "hi"')
  })

  it('writes files, sign-in, the timeout and unchecked certificates', () => {
    const code = toPython(parseCurl(`${FORM} -k -m 10`))
    expect(code).toContain('    "name": (None, "Ada"),')
    expect(code).toContain('    "photo": open("me.png", "rb"),')
    expect(code).toContain('    files=files,')
    expect(code).toContain('    auth=("ada", "secret"),')
    expect(code).toContain('    timeout=10,')
    expect(code).toContain('    verify=False,')
  })

  it('uses request() for a method without a function of its own', () => {
    expect(toPython(parseCurl('curl -X PURGE https://example.com/cache'))).toContain(
      'requests.request(\n    "PURGE",\n    "https://example.com/cache",\n)',
    )
    const put = toPython(parseCurl("curl -X PUT https://example.com -d 'plain text'"))
    expect(put).toContain('data = "plain text"')
    expect(put).toContain('    data=data,')
  })
})

describe('toGo', () => {
  it('writes a whole program for a plain GET', () => {
    const code = toGo(parseCurl(GET))
    expect(lines(code)[0]).toBe('package main')
    expect(code).toContain(
      '\treq, err := http.NewRequest("GET", "https://api.example.com/users", nil)',
    )
    expect(code).toContain('\tresp, err := http.DefaultClient.Do(req)')
    expect(code).toContain('\tdefer resp.Body.Close()')
    expect(code).not.toContain('"strings"')
  })

  it('sends a body, headers and the Host', () => {
    const code = toGo(parseCurl(`${JSON_POST} -H 'Host: internal.example.com'`))
    expect(code).toContain('\t"strings"')
    expect(code).toContain('strings.NewReader(')
    expect(code).toContain('\treq.Header.Set("X-Trace-Id", "abc")')
    expect(code).toContain('\treq.Host = "internal.example.com"')
  })

  it('makes a client of its own for a timeout or unchecked certificates', () => {
    const whole = toGo(parseCurl(`${GET} -m 30`))
    expect(whole).toContain('\t\tTimeout: 30 * time.Second,')
    expect(whole).not.toContain('crypto/tls')
    expect(whole).toContain('\tresp, err := client.Do(req)')
    const part = toGo(parseCurl(`${GET} -m 0.5 -k`))
    expect(part).toContain('\t\tTimeout: 500 * time.Millisecond,')
    expect(part).toContain('InsecureSkipVerify: true')
    const unchecked = toGo(parseCurl(`${GET} -k`))
    expect(unchecked).toContain('\t"crypto/tls"')
    expect(unchecked).not.toContain('\t"time"')
  })

  it('builds a multipart form with its files, and signs in', () => {
    const code = toGo(parseCurl(FORM))
    expect(code).toContain('\t"mime/multipart"')
    expect(code).toContain('writer.WriteField("name", "Ada")')
    expect(code).toMatch(/addFile\(writer, "photo", "me\.png"\)/)
    expect(code).toContain('\treq.Header.Set("Content-Type", writer.FormDataContentType())')
    expect(code).toContain('\treq.SetBasicAuth("ada", "secret")')
  })

  it('writes a body with a backtick as an ordinary string', () => {
    const code = toGo(parseCurl("curl https://example.com -d 'a `quoted` word'"))
    expect(code).toContain('"a `quoted` word"')
  })
})

describe('the less common shapes', () => {
  const LIST = `curl https://example.com -H 'Content-Type: application/json' -d '[{"id": 1}, {"id": 2}]'`

  it('writes a list of objects over several lines', () => {
    expect(toFetch(parseCurl(LIST))).toContain(
      '  body: JSON.stringify([\n    {\n      id: 1,\n    },',
    )
    expect(toPython(parseCurl(LIST))).toContain('json_data = [\n    {\n        "id": 1,\n    },')
  })

  it('sends text outside Latin-1 as bytes from Python', () => {
    expect(toPython(parseCurl("curl https://example.com -d 'name=\u{17d}eljko'"))).toContain(
      'data = "name=\u{17d}eljko".encode("utf-8")',
    )
  })

  it('leaves the file helper out of a Go form without files', () => {
    const code = toGo(parseCurl("curl https://example.com -F 'name=Ada'"))
    expect(code).toContain('writer.WriteField("name", "Ada")')
    expect(code).not.toContain('addFile')
    expect(code).not.toContain('"os"')
  })
})
