import { describe, expect, it } from 'vitest'
import {
  MAX_SIZE,
  examples,
  integrityValues,
  kindOf,
  readFile,
  tag,
  textIntegrity,
} from './tool.js'

describe('SRI hash generator', () => {
  it.each(examples)('hashes $text', async ({ text, values }) => {
    expect(await textIntegrity(text)).toMatchObject(values)
  })

  it('hashes bytes that are not text', async () => {
    const values = await integrityValues(Uint8Array.from([0xff, 0x00, 0xfe]))
    expect(Object.keys(values)).toEqual(['sha256', 'sha384', 'sha512'])
    expect(values.sha256).toBe('sha256-r5zt3J2LCKwJ4ZlL/SBFm143dCXfc1TfzjUBmSgopbc=')
  })

  it('reads a file', async () => {
    const file = new File(["alert('Hello, world.');"], 'hello.js', { type: 'text/javascript' })
    const read = await readFile(file)
    expect(read).toMatchObject({ name: 'hello.js', size: 23 })
    expect(read.values.sha384).toBe(examples[0].values.sha384)
  })

  it('refuses a file that is too large', async () => {
    await expect(readFile({ name: 'big.js', size: MAX_SIZE + 1 })).rejects.toThrow(
      'This file is 20 MB; the limit is 20 MB.',
    )
  })

  it('tells style sheets from scripts by their name', () => {
    expect(kindOf('site.min.CSS')).toBe('style')
    expect(kindOf('app.js')).toBe('script')
    expect(kindOf('css')).toBe('script')
  })

  it('writes the tag for a script and for a style sheet', () => {
    const integrity = 'sha384-abc'
    expect(tag({ integrity, url: ' https://cdn.example.com/app.js?v=1&m=2 ' })).toBe(
      '<script src="https://cdn.example.com/app.js?v=1&amp;m=2" integrity="sha384-abc" crossorigin="anonymous"></script>',
    )
    expect(tag({ integrity, url: '/site.css', kind: 'style' })).toBe(
      '<link rel="stylesheet" href="/site.css" integrity="sha384-abc" crossorigin="anonymous">',
    )
  })

  it('uses the name of the file when there is no address', () => {
    const integrity = 'sha256-abc'
    expect(tag({ integrity, name: 'app.js' })).toContain('src="app.js"')
    expect(tag({ integrity, url: '  ', kind: 'style', name: 'a"b.css' })).toContain(
      'href="a&quot;b.css"',
    )
    expect(tag({ integrity })).toContain('src="script.js"')
    expect(tag({ integrity, kind: 'style' })).toContain('href="style.css"')
  })
})
