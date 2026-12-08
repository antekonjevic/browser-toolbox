import { JSONPathEnvironment } from 'json-p3'
import { describe, expect, it, vi } from 'vitest'
import { ToolError } from '../../lib/tool-error.js'
import { SAMPLE, SYNTAX, queryJson } from './tool.js'

describe('queryJson', () => {
  it('returns each match with its normalized path', () => {
    expect(queryJson(SAMPLE.query, SAMPLE.json)).toEqual([
      { path: "$['store']['book'][0]['title']", value: 'Sayings of the Century' },
      { path: "$['store']['book'][2]['title']", value: 'Moby Dick' },
    ])
    expect(queryJson('$..price', SAMPLE.json).map((m) => m.value)).toEqual([
      8.95, 12.99, 8.99, 19.95,
    ])
    expect(queryJson('$.nothing', '{}')).toEqual([])
  })

  it('runs every query in the syntax table', () => {
    for (const [query] of SYNTAX) expect(() => queryJson(query, SAMPLE.json)).not.toThrow()
  })

  it('explains bad queries and bad JSON', () => {
    expect(() => queryJson('$.store[?@.a == ]', '{}')).toThrow(
      new ToolError("JSONPath column 17: unexpected '']'' (])"),
    )
    expect(() => queryJson('$[?foo(@)]', '{}')).toThrow("JSONPath column 4: unknown function 'foo'")
    vi.spyOn(JSONPathEnvironment.prototype, 'query').mockImplementationOnce(() => {
      throw new TypeError('a bug')
    })
    expect(() => queryJson('$', '{}')).toThrow(
      new ToolError('JSONPath this query could not be run.'),
    )
    expect(() => queryJson(' ', '{}')).toThrow('Enter a JSONPath query, starting with $.')
    expect(() => queryJson('$', '{')).toThrow(/^JSON: /)
  })
})
