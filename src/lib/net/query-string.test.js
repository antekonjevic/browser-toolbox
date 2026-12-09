import { describe, expect, it } from 'vitest'
import { pairsToValue, queryPairs, valueToQuery } from './query-string.js'

describe('queryPairs', () => {
  it('reads names and values, decoded and in order', () => {
    expect(queryPairs('a=1&b=two+words&c=caf%C3%A9&a=2')).toEqual([
      ['a', '1'],
      ['b', 'two words'],
      ['c', 'café'],
      ['a', '2'],
    ])
    expect(queryPairs('flag&empty=&x=a=b;y=2&&')).toEqual([
      ['flag', ''],
      ['empty', ''],
      ['x', 'a=b'],
      ['y', '2'],
    ])
    expect(queryPairs('')).toEqual([])
  })

  it('takes the query out of a whole address', () => {
    expect(queryPairs('https://example.com/search?q=tea&page=2#top')).toEqual([
      ['q', 'tea'],
      ['page', '2'],
    ])
    expect(queryPairs('?q=tea')).toEqual([['q', 'tea']])
    expect(queryPairs('/search?q=tea#a=b')).toEqual([['q', 'tea']])
    expect(queryPairs('https://example.com/page')).toEqual([])
    expect(queryPairs('q=tea#frag')).toEqual([['q', 'tea']])
  })

  it('refuses a broken percent code', () => {
    expect(() => queryPairs('a=100%')).toThrow(/has a % that is not followed by a valid code/)
    expect(() => queryPairs('%zz=1')).toThrow(expect.objectContaining({ name: 'ToolError' }))
  })
})

describe('pairsToValue', () => {
  it('keeps every value of a repeated name', () => {
    expect(
      pairsToValue([
        ['a', '1'],
        ['a', '2'],
        ['a', '3'],
        ['b', 'x'],
      ]),
    ).toEqual({
      a: ['1', '2', '3'],
      b: 'x',
    })
  })

  it('builds objects and lists from brackets', () => {
    expect(
      pairsToValue([
        ['user[name]', 'Ada'],
        ['user[langs][]', 'en'],
        ['user[langs][]', 'fr'],
        ['item[0]', 'a'],
        ['item[1]', 'b'],
        ['deep[a][b][c]', '1'],
      ]),
    ).toEqual({
      user: { name: 'Ada', langs: ['en', 'fr'] },
      item: ['a', 'b'],
      deep: { a: { b: { c: '1' } } },
    })
    // "[]" inside an object takes the next free number.
    expect(
      pairsToValue([
        ['a[x]', '1'],
        ['a[]', '2'],
      ]),
    ).toEqual({ a: { x: '1', 1: '2' } })
    // A plain value gives way to the object that comes after it.
    expect(
      pairsToValue([
        ['a', '1'],
        ['a[b]', '2'],
      ]),
    ).toEqual({ a: { b: '2' } })
    expect(
      pairsToValue([
        ['a[b]', '1'],
        ['a[b]', '2'],
      ]),
    ).toEqual({ a: { b: ['1', '2'] } })
  })

  it('leaves brackets alone when asked', () => {
    expect(
      pairsToValue(
        [
          ['user[name]', 'Ada'],
          ['tag[]', 'a'],
        ],
        { nested: false },
      ),
    ).toEqual({
      'user[name]': 'Ada',
      'tag[]': 'a',
    })
    // Brackets that do not close are part of the name.
    expect(
      pairsToValue([
        ['a[b', '1'],
        ['[x]', '2'],
      ]),
    ).toEqual({ 'a[b': '1', '[x]': '2' })
  })

  it('turns numbers, true, false and null into values when asked', () => {
    const pairs = [
      ['n', '42'],
      ['f', '-1.5'],
      ['t', 'true'],
      ['no', 'false'],
      ['nil', 'null'],
      ['zip', '01234'],
      ['big', '1e3'],
      ['s', 'tea'],
    ]
    expect(pairsToValue(pairs, { types: true })).toEqual({
      n: 42,
      f: -1.5,
      t: true,
      no: false,
      nil: null,
      zip: '01234',
      big: '1e3',
      s: 'tea',
    })
    expect(pairsToValue(pairs).n).toBe('42')
  })
})

describe('valueToQuery', () => {
  const value = {
    q: 'two words',
    tag: ['a', 'b&c'],
    user: { name: 'Ada', langs: ['en', 'fr'] },
    none: null,
    n: 5,
    ok: true,
  }

  it('writes lists in each of the four ways', () => {
    expect(valueToQuery(value)).toBe(
      'q=two%20words&tag=a&tag=b%26c&user[name]=Ada&user[langs]=en&user[langs]=fr&none=&n=5&ok=true',
    )
    expect(valueToQuery({ tag: ['a', 'b'] }, { arrays: 'brackets' })).toBe('tag[]=a&tag[]=b')
    expect(valueToQuery({ tag: ['a', 'b'] }, { arrays: 'indices' })).toBe('tag[0]=a&tag[1]=b')
    expect(valueToQuery({ tag: ['a', 'b c', null] }, { arrays: 'comma' })).toBe('tag=a,b%20c,')
    expect(valueToQuery({ q: 'two words' }, { plus: true })).toBe('q=two+words')
  })

  it('gives a list of objects its positions, however lists are written', () => {
    const people = { people: [{ name: 'Ada' }, { name: 'Bob' }] }
    for (const arrays of ['repeat', 'brackets', 'indices', 'comma']) {
      expect(valueToQuery(people, { arrays })).toBe('people[0][name]=Ada&people[1][name]=Bob')
    }
    expect(valueToQuery({ grid: [[1, 2], [3]] }, { arrays: 'comma' })).toBe('grid[0]=1,2&grid[1]=3')
  })

  it('encodes names too, and writes nothing for an empty object', () => {
    expect(valueToQuery({ 'a b': 1, x: { 'c&d': 2 } })).toBe('a%20b=1&x[c%26d]=2')
    expect(valueToQuery({})).toBe('')
    expect(valueToQuery({ empty: [] })).toBe('')
  })

  it.each([[[1, 2]], ['text'], [null], [5]])('refuses %j', (wrong) => {
    expect(() => valueToQuery(wrong)).toThrow('A query string needs a JSON object')
  })

  it('reads back what it wrote', () => {
    const query = valueToQuery(value, { arrays: 'indices' })
    expect(pairsToValue(queryPairs(query), { types: true })).toEqual({ ...value, none: '' })
  })
})
