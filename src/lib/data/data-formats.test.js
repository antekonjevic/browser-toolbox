import { describe, expect, it } from 'vitest'
import { readCsv, readXml, tableOf, writeCsvValue, writeJson, writeXml } from './data-formats.js'
import { readToml, writeToml } from './toml-format.js'
import { readYaml, writeYaml } from './yaml-format.js'
import { ToolError } from '#toolkit/tool-error.js'

describe('JSON', () => {
  it('writes two spaces a level', () => {
    expect(writeJson({ a: [1, 'x'] })).toBe('{\n  "a": [\n    1,\n    "x"\n  ]\n}')
  })
  it.each([
    [{ a: { b: Infinity } }, 'JSON has no Infinity (at “a.b”).'],
    [[1, NaN], 'JSON has no NaN (at “[1]”).'],
    [-Infinity, 'JSON has no -Infinity (at the top level).'],
  ])('refuses %j', (value, message) => {
    expect(() => writeJson(value)).toThrow(message)
  })
})

describe('YAML', () => {
  it('reads YAML 1.2: no yes/no booleans, no timestamps', () => {
    expect(readYaml('a: yes\nd: 2001-12-14\nn: ~\nlist: [1, 0x1F]\ninf: .inf')).toEqual({
      a: 'yes',
      d: '2001-12-14',
      n: null,
      list: [1, 31],
      inf: Infinity,
    })
  })

  it.each([
    ['', 'There is no YAML to read.'],
    ['a: 1\n b: 2', 'Line 1, column 4: Nested mappings are not allowed in compact mappings.'],
    ['a: 1\n---\nb: 2', 'Line 2, column 1: Source contains multiple documents'],
    ['a: [1,', 'Line 1, column 7:'],
  ])('refuses %j', (text, message) => {
    expect(() => readYaml(text)).toThrow(ToolError)
    expect(() => readYaml(text)).toThrow(message)
  })

  it('says so in plain words when the nesting is too deep to read', () => {
    const read = () => readYaml('['.repeat(30000))
    expect(read).toThrow(ToolError)
    expect(read).toThrow(/^The YAML is nested too deeply to read\.$/)
  })

  it('stops alias bombs', () => {
    const bomb = [
      'a: &a [x, x]',
      ...Array.from(
        { length: 8 },
        (_, i) => `${'bcdefghi'[i]}: &${'bcdefghi'[i]} [*${'abcdefgh'[i]}, *${'abcdefgh'[i]}]`,
      ),
    ].join('\n')
    expect(() => readYaml(bomb)).toThrow()
  })

  it('writes without folding long strings', () => {
    const long = 'word '.repeat(30).trim()
    expect(writeYaml({ long, list: [1, { n: null }], s: 'yes', e: '' })).toBe(
      `long: ${long}\nlist:\n  - 1\n  - n: null\ns: yes\ne: ""`,
    )
  })
})

describe('TOML', () => {
  it('reads tables, arrays of tables, and dates as text', () => {
    expect(
      readToml(
        'title = "x"\nwhen = 1979-05-27T07:32:00Z\nday = 1979-05-27\n[owner]\nname = "Tom"\n[[rows]]\na = 1',
      ),
    ).toEqual({
      title: 'x',
      when: '1979-05-27T07:32:00.000Z',
      day: '1979-05-27',
      owner: { name: 'Tom' },
      rows: [{ a: 1 }],
    })
  })

  it.each([
    ['', 'There is no TOML to read.'],
    ['a = \nb = 2', 'Line 1, column 5: invalid value.'],
    ['big = 9007199254740993', 'Line 1, column 7: integer value cannot be represented losslessly.'],
  ])('refuses %j', (text, message) => {
    expect(() => readToml(text)).toThrow(ToolError)
    expect(() => readToml(text)).toThrow(message)
  })

  it('writes tables', () => {
    expect(writeToml({ title: 'x', owner: { name: 'Tom' }, rows: [{ a: 1 }, { a: 2 }] })).toBe(
      'title = "x"\n\n[owner]\nname = "Tom"\n\n[[rows]]\na = 1\n\n[[rows]]\na = 2',
    )
  })

  it.each([
    [[1], 'but this is a list.'],
    [null, 'but this is null.'],
    ['x', 'but this is a string.'],
    [{ a: { b: null } }, 'TOML has no null (at “a.b”).'],
    [{ a: [1, null] }, 'TOML has no null (at “a[1]”).'],
  ])('refuses %j', (value, message) => {
    expect(() => writeToml(value)).toThrow(message)
  })
})

describe('XML', () => {
  it('reads with or without types', () => {
    expect(readXml('<r n="1"><v>true</v></r>')).toEqual({ r: { '@n': 1, v: true } })
    expect(readXml('<r n="1"><v>true</v></r>', { types: false })).toEqual({
      r: { '@n': '1', v: 'true' },
    })
  })
  it('writes', () => {
    expect(writeXml({ a: 1 })).toBe('<?xml version="1.0" encoding="UTF-8"?>\n<a>1</a>')
  })
})

describe('CSV', () => {
  it('reads records', () => {
    expect(readCsv('a;b\n1;x', { types: true })).toEqual([{ a: 1, b: 'x' }])
  })

  it.each([
    [[{ a: 1 }], [{ a: 1 }]],
    [{ rows: [{ a: 1 }] }, [{ a: 1 }]],
    [{ rows: { row: [{ a: 1 }] } }, [{ a: 1 }]],
    [{ rows: { row: { a: 1, b: 2 } } }, [{ a: 1, b: 2 }]],
    [{ name: 'Ada' }, [{ name: 'Ada' }]],
  ])('tableOf(%j)', (value, table) => {
    expect(tableOf(value)).toEqual(table)
  })

  it('refuses values that are not tables', () => {
    expect(() => tableOf('text')).toThrow('Only tabular data converts to CSV')
    expect(() => tableOf(null)).toThrow(ToolError)
  })

  it('writes with a delimiter and with or without a header', () => {
    expect(writeCsvValue({ rows: [{ a: 1, b: 'x;y' }] }, { delimiter: ';' })).toBe('a;b\n1;"x;y"')
    expect(writeCsvValue([{ a: 1 }], { header: false })).toBe('1')
  })
})
