import { describe, expect, it } from 'vitest'
import { parseCsv, writeCsv } from '#lib/data/csv.js'
import {
  ALIGNMENTS,
  TABLE_STYLES,
  displayWidth,
  drawTable,
  markdownTable,
  padCell,
  parseMarkdownTable,
  squareRows,
} from './tables.js'

describe('displayWidth', () => {
  it('counts the columns a text takes in a fixed-width font', () => {
    expect(displayWidth('')).toBe(0)
    expect(displayWidth('hello, world')).toBe(12)
    expect(displayWidth('café')).toBe(4)
    expect(displayWidth('cafe\u{301}')).toBe(4)
    expect(displayWidth('漢字')).toBe(4)
    expect(displayWidth('ｆｕｌｌ')).toBe(8)
    expect(displayWidth('👍')).toBe(2)
    expect(displayWidth('👍🏽')).toBe(2)
    expect(displayWidth('👨\u{200d}👩\u{200d}👧')).toBe(2)
    expect(displayWidth('❤\u{fe0f}')).toBe(2)
    expect(displayWidth('a\u{200b}b')).toBe(2)
    expect(displayWidth('─┼─')).toBe(3)
  })
})

describe('padCell and squareRows', () => {
  it('fills a cell up on the side its alignment leaves free', () => {
    expect(padCell('ab', 5)).toBe('ab   ')
    expect(padCell('ab', 5, 'right')).toBe('   ab')
    expect(padCell('ab', 5, 'center')).toBe(' ab  ')
    expect(padCell('ab', 6, 'center')).toBe('  ab  ')
    expect(padCell('漢', 4)).toBe('漢  ')
    expect(padCell('too long', 3, 'right')).toBe('too long')
  })

  it('makes rows equally long', () => {
    expect(squareRows([['a'], ['b', 'c', 'd'], []])).toEqual([
      ['a', '', ''],
      ['b', 'c', 'd'],
      ['', '', ''],
    ])
    expect(squareRows([])).toEqual([])
  })
})

describe('markdownTable', () => {
  const rows = [
    ['name', 'age'],
    ['Ada', '36'],
  ]

  it('writes a header, a line of dashes and the rows, lined up', () => {
    expect(markdownTable(rows)).toBe('| name | age |\n| ---- | --- |\n| Ada  | 36  |')
    expect(markdownTable(rows, { pretty: false })).toBe(
      '| name | age |\n| --- | --- |\n| Ada | 36 |',
    )
  })

  it('marks the alignment in the line of dashes, for all columns or each', () => {
    expect(markdownTable(rows, { align: 'left' }).split('\n')[1]).toBe('| :--- | :-- |')
    expect(markdownTable(rows, { align: 'center' })).toBe(
      '| name | age |\n| :--: | :-: |\n| Ada  | 36  |',
    )
    expect(markdownTable(rows, { align: ['right'] })).toBe(
      '| name | age |\n| ---: | --- |\n|  Ada | 36  |',
    )
    expect(ALIGNMENTS).toEqual(['none', 'left', 'center', 'right'])
  })

  it('leaves the header empty when the first row is no header', () => {
    expect(markdownTable(rows, { header: false })).toBe(
      '|      |     |\n| ---- | --- |\n| name | age |\n| Ada  | 36  |',
    )
  })

  it('escapes pipes, keeps a line break as <br>, and fills short rows', () => {
    expect(markdownTable([['a|b', ' x '], ['two\r\nlines']], { pretty: false })).toBe(
      '| a\\|b | x |\n| --- | --- |\n| two<br>lines |  |',
    )
  })

  it('gives nothing for no rows or no cells', () => {
    expect(markdownTable([])).toBe('')
    expect(markdownTable([[], []])).toBe('')
  })
})

describe('parseMarkdownTable', () => {
  it('reads the cells and the alignment of each column', () => {
    const table = '| name | age | city | x |\n| :--- | :-: | ---: | - |\n| Ada | 36 | London | |'
    expect(parseMarkdownTable(table)).toEqual({
      rows: [
        ['name', 'age', 'city', 'x'],
        ['Ada', '36', 'London', ''],
      ],
      align: ['left', 'center', 'right', 'none'],
      header: true,
    })
  })

  it('reads a table without pipes at the ends, and only the first table of a text', () => {
    const text = 'Intro\n\na | b\n--- | ---\n1 | 2\n\nMore text\n\n| c |\n| - |\n| 3 |'
    expect(parseMarkdownTable(text).rows).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  it('restores escaped pipes and line breaks, and fills short rows', () => {
    const { rows } = parseMarkdownTable('| a\\|b | c |\r\n|---|---|\r\n| two<br>lines<BR/>x |')
    expect(rows).toEqual([
      ['a|b', 'c'],
      ['two\nlines\nx', ''],
    ])
  })

  it('reads lines of cells without a line of dashes as rows', () => {
    expect(parseMarkdownTable('| 1 | 2 |\n| 3 | 4 | 5 |')).toEqual({
      rows: [
        ['1', '2', ''],
        ['3', '4', '5'],
      ],
      align: ['none', 'none', 'none'],
      header: false,
    })
    expect(parseMarkdownTable('|').rows).toEqual([[]])
    expect(parseMarkdownTable('a | b').header).toBe(false)
    // A rule shorter than the header leaves the other columns without an alignment.
    expect(parseMarkdownTable('a | b\n:-: |').align).toEqual(['center', 'none'])
  })

  it('refuses a text without a table', () => {
    expect(() => parseMarkdownTable('just words')).toThrow(/no table/)
    expect(() => parseMarkdownTable('')).toThrow(/no table/)
  })

  it('gives back what markdownTable wrote', () => {
    const rows = [
      ['item', 'note'],
      ['a|b', 'two\nlines'],
      ['漢字', ''],
    ]
    for (const pretty of [true, false]) {
      const read = parseMarkdownTable(markdownTable(rows, { align: ['left', 'right'], pretty }))
      expect(read.rows).toEqual(rows)
      expect(read.align).toEqual(['left', 'right'])
    }
    const csv = 'name,note\n"Tea, green","say ""hi"""\nx,'
    const there = markdownTable(parseCsv(csv).rows)
    expect(writeCsv(parseMarkdownTable(there).rows)).toBe(csv)
  })
})

describe('drawTable', () => {
  const rows = [
    ['name', 'n'],
    ['Ada', '36'],
    ['Bo', '-1.5%'],
  ]

  it('draws lines around the cells, with one under the header', () => {
    expect(drawTable(rows)).toBe(
      [
        '┌──────┬───────┐',
        '│ name │ n     │',
        '├──────┼───────┤',
        '│ Ada  │    36 │',
        '│ Bo   │ -1.5% │',
        '└──────┴───────┘',
      ].join('\n'),
    )
  })

  it('draws in every style', () => {
    expect(Object.keys(TABLE_STYLES)).toEqual(['light', 'rounded', 'heavy', 'double', 'ascii'])
    expect(drawTable([['a']], { style: 'ascii' })).toBe('+---+\n| a |\n+---+')
    expect(drawTable([['a']], { style: 'rounded' })).toBe('╭───╮\n│ a │\n╰───╯')
    expect(drawTable([['a']], { style: 'heavy' })).toBe('┏━━━┓\n┃ a ┃\n┗━━━┛')
    expect(drawTable([['a']], { style: 'double' })).toBe('╔═══╗\n║ a ║\n╚═══╝')
  })

  it('leaves the header line out, or draws a line between all rows', () => {
    expect(drawTable(rows, { header: false }).split('\n')).toHaveLength(5)
    expect(drawTable(rows, { rowLines: true }).split('\n')).toHaveLength(7)
    expect(drawTable(rows, { header: false, rowLines: true }).split('\n')).toHaveLength(7)
  })

  it('sets numbers to the right, except in the header and when asked not to', () => {
    const numbers = [
      ['10', 'x'],
      ['2', 'wide cell'],
      ['1,234.5', ''],
      ['n/a', ''],
    ]
    expect(drawTable(numbers, { header: false }).split('\n').slice(1, 4)).toEqual([
      '│      10 │ x         │',
      '│       2 │ wide cell │',
      '│ 1,234.5 │           │',
    ])
    expect(drawTable(numbers).split('\n')[1]).toBe('│ 10      │ x         │')
    expect(drawTable(numbers, { numbers: false }).split('\n')[3]).toBe('│ 2       │ wide cell │')
  })

  it('gives a cell with line breaks as many lines as it has, and fills short rows', () => {
    expect(drawTable([['two\nlines', 'x'], ['y']], { header: false })).toBe(
      ['┌───────┬───┐', '│ two   │ x │', '│ lines │   │', '│ y     │   │', '└───────┴───┘'].join(
        '\n',
      ),
    )
  })

  it('lines up wide characters by the columns they take', () => {
    const lines = drawTable(
      [
        ['漢字', '👍🏽'],
        ['ab', 'c'],
      ],
      { header: false },
    ).split('\n')
    expect(lines[1]).toBe('│ 漢字 │ 👍🏽 │')
    expect(lines[2]).toBe('│ ab   │ c  │')
  })

  it('gives nothing for no rows or no cells', () => {
    expect(drawTable([])).toBe('')
    expect(drawTable([[]])).toBe('')
  })
})
