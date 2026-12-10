// Tables written as text: Markdown tables, and tables drawn with lines for a
// fixed-width font.
import { ToolError } from '#toolkit/tool-error.js'

// Characters that take two columns in a fixed-width font: East Asian wide and
// full-width forms, and emoji that are drawn as pictures.
const WIDE =
  /[\u{1100}-\u{115f}\u{2e80}-\u{303e}\u{3041}-\u{33ff}\u{3400}-\u{4dbf}\u{4e00}-\u{9fff}\u{a000}-\u{a4cf}\u{ac00}-\u{d7a3}\u{f900}-\u{faff}\u{fe30}-\u{fe4f}\u{ff00}-\u{ff60}\u{ffe0}-\u{ffe6}\u{20000}-\u{3fffd}]|\p{Emoji_Presentation}|\u{fe0f}/u
// Marks that sit on the character before them, and characters that are not drawn.
const NO_WIDTH = /^[\p{M}\p{Cf}]/u

let graphemes

/** How many columns a text takes in a fixed-width font: 2 for a wide character or an emoji. */
export function displayWidth(text) {
  // Nothing but plain letters, digits and signs: one column each.
  if (/^[\u{20}-\u{7e}]*$/u.test(text)) return text.length
  graphemes ??= new Intl.Segmenter('en', { granularity: 'grapheme' })
  let width = 0
  for (const { segment } of graphemes.segment(text)) {
    if (WIDE.test(segment)) width += 2
    else if (!NO_WIDTH.test(segment)) width += 1
  }
  return width
}

/** A text filled up with spaces to a width, on the side its alignment leaves free. */
export function padCell(text, width, align = 'left') {
  const room = Math.max(0, width - displayWidth(text))
  if (align === 'right') return ' '.repeat(room) + text
  if (align === 'center') {
    const before = Math.floor(room / 2)
    return ' '.repeat(before) + text + ' '.repeat(room - before)
  }
  return text + ' '.repeat(room)
}

/** Rows made equally long, with empty cells at the end of the short ones. */
export function squareRows(rows) {
  const width = Math.max(0, ...rows.map((row) => row.length))
  return rows.map((row) => [...row, ...Array(width - row.length).fill('')])
}

export const ALIGNMENTS = ['none', 'left', 'center', 'right']

const RULES = { none: ['-', '-'], left: [':', '-'], center: [':', ':'], right: ['-', ':'] }

/** A cell the way a Markdown table needs it: one line, with its pipes escaped. */
const markdownCell = (text) =>
  text
    .trim()
    .replace(/\r\n|\r|\n/g, '<br>')
    .replace(/\|/g, '\\|')

/**
 * Rows of cells as a Markdown table (the GitHub kind). The first row is the
 * header; with `header: false` the header is left empty, because a table
 * cannot go without one. `align` is one alignment for every column or a list
 * with one for each; `pretty` lines the columns up.
 */
export function markdownTable(rows, { header = true, align = 'none', pretty = true } = {}) {
  const cells = squareRows(rows).map((row) => row.map(markdownCell))
  if (cells.length === 0 || cells[0].length === 0) return ''
  const columns = cells[0].length
  const all = header ? cells : [Array(columns).fill(''), ...cells]
  const aligns = Array.from(
    { length: columns },
    (_, i) => (Array.isArray(align) ? align[i] : align) ?? 'none',
  )
  const widths = aligns.map((_, i) =>
    pretty ? Math.max(3, ...all.map((row) => displayWidth(row[i]))) : 3,
  )
  const line = (row) =>
    `| ${row.map((cell, i) => (pretty ? padCell(cell, widths[i], aligns[i]) : cell)).join(' | ')} |`
  const rule = aligns.map((name, i) => {
    const [first, last] = RULES[name]
    return first + '-'.repeat(widths[i] - 2) + last
  })
  return [line(all[0]), `| ${rule.join(' | ')} |`, ...all.slice(1).map(line)].join('\n')
}

/** The cells of one line of a Markdown table: split at pipes that are not escaped. */
function splitLine(line) {
  const cells = []
  let cell = ''
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\' && line[i + 1] === '|') {
      cell += '|'
      i++
    } else if (line[i] === '|') {
      cells.push(cell)
      cell = ''
    } else {
      cell += line[i]
    }
  }
  cells.push(cell)
  // The pipes at the two ends of a line stand around the row, not between cells.
  if (cells[0].trim() === '') cells.shift()
  if (cells.length > 0 && cells.at(-1).trim() === '') cells.pop()
  return cells.map((text) => text.trim().replace(/<br\s*\/?>/gi, '\n'))
}

const RULE_CELL = /^:?-+:?$/
const alignOf = (rule) => {
  const [left, right] = [rule.startsWith(':'), rule.endsWith(':')]
  if (left && right) return 'center'
  if (right) return 'right'
  return left ? 'left' : 'none'
}

/**
 * Reads the first Markdown table of a text: { rows, align, header }. `rows`
 * starts with the header row, `align` has the alignment of each column, and
 * `header` says whether the line of dashes under a header was there.
 */
export function parseMarkdownTable(text) {
  const lines = text.split(/\r\n|\r|\n/)
  const first = lines.findIndex((line) => line.includes('|'))
  if (first < 0) {
    throw new ToolError(
      'There is no table here. A Markdown table has its cells between pipes: | a | b |',
    )
  }
  const count = lines.slice(first).findIndex((line) => !line.includes('|'))
  const table = lines.slice(first, count < 0 ? undefined : first + count).map(splitLine)
  const rule = table[1]
  const header = rule !== undefined && rule.length > 0 && rule.every((cell) => RULE_CELL.test(cell))
  const rows = squareRows(header ? [table[0], ...table.slice(2)] : table)
  const width = rows[0].length
  const align = Array.from({ length: width }, (_, i) => (header ? alignOf(rule[i] ?? '-') : 'none'))
  return { rows, align, header }
}

// The lines of each way of drawing: across, down, and the corners and
// crossings of the top, the middle and the bottom line, from left to right.
export const TABLE_STYLES = {
  light: { across: '─', down: '│', top: '┌┬┐', middle: '├┼┤', bottom: '└┴┘' },
  rounded: { across: '─', down: '│', top: '╭┬╮', middle: '├┼┤', bottom: '╰┴╯' },
  heavy: { across: '━', down: '┃', top: '┏┳┓', middle: '┣╋┫', bottom: '┗┻┛' },
  double: { across: '═', down: '║', top: '╔╦╗', middle: '╠╬╣', bottom: '╚╩╝' },
  ascii: { across: '-', down: '|', top: '+++', middle: '+++', bottom: '+++' },
}

const NUMBER = /^[+-]?(\d[\d,]*)?\.?\d+%?$/

/**
 * Rows of cells as a table drawn with lines. `style` is one of TABLE_STYLES;
 * `header` puts a line under the first row, `rowLines` one between all rows,
 * and `numbers` sets cells that hold a number to the right (never the header).
 * A cell with line breaks takes as many lines as it has.
 */
export function drawTable(
  rows,
  { style = 'light', header = true, rowLines = false, numbers = true } = {},
) {
  const cells = squareRows(rows).map((row) => row.map((cell) => cell.trim().split(/\r\n|\r|\n/)))
  if (cells.length === 0 || cells[0].length === 0) return ''
  const { across, down, top, middle, bottom } = TABLE_STYLES[style]
  const widths = cells[0].map((_, i) =>
    Math.max(...cells.flatMap((row) => row[i].map(displayWidth))),
  )
  const rule = ([left, cross, right]) =>
    left + widths.map((width) => across.repeat(width + 2)).join(cross) + right
  const out = [rule(top)]
  cells.forEach((row, at) => {
    const height = Math.max(...row.map((cell) => cell.length))
    for (let line = 0; line < height; line++) {
      const parts = row.map((cell, i) => {
        const text = cell[line] ?? ''
        const right = numbers && !(header && at === 0) && NUMBER.test(text)
        return padCell(text, widths[i], right ? 'right' : 'left')
      })
      out.push(`${down} ${parts.join(` ${down} `)} ${down}`)
    }
    const last = at === cells.length - 1
    if (!last && (rowLines || (header && at === 0))) out.push(rule(middle))
  })
  out.push(rule(bottom))
  return out.join('\n')
}
