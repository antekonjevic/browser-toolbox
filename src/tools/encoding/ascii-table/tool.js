// The 128 ASCII characters, and finding them by character, code or name.

// Control characters 0 to 31: abbreviation, name and the escape C-like languages use.
const CONTROL = [
  ['NUL', 'Null', '\\0'],
  ['SOH', 'Start of heading'],
  ['STX', 'Start of text'],
  ['ETX', 'End of text'],
  ['EOT', 'End of transmission'],
  ['ENQ', 'Enquiry'],
  ['ACK', 'Acknowledge'],
  ['BEL', 'Bell', '\\a'],
  ['BS', 'Backspace', '\\b'],
  ['HT', 'Horizontal tab', '\\t'],
  ['LF', 'Line feed', '\\n'],
  ['VT', 'Vertical tab', '\\v'],
  ['FF', 'Form feed', '\\f'],
  ['CR', 'Carriage return', '\\r'],
  ['SO', 'Shift out'],
  ['SI', 'Shift in'],
  ['DLE', 'Data link escape'],
  ['DC1', 'Device control 1 (XON)'],
  ['DC2', 'Device control 2'],
  ['DC3', 'Device control 3 (XOFF)'],
  ['DC4', 'Device control 4'],
  ['NAK', 'Negative acknowledge'],
  ['SYN', 'Synchronous idle'],
  ['ETB', 'End of transmission block'],
  ['CAN', 'Cancel'],
  ['EM', 'End of medium'],
  ['SUB', 'Substitute'],
  ['ESC', 'Escape', '\\e'],
  ['FS', 'File separator'],
  ['GS', 'Group separator'],
  ['RS', 'Record separator'],
  ['US', 'Unit separator'],
]

// Unicode names, with the everyday name first where it differs.
const SYMBOLS = {
  ' ': 'Space',
  '!': 'Exclamation mark',
  '"': 'Double quote (quotation mark)',
  '#': 'Hash (number sign)',
  $: 'Dollar sign',
  '%': 'Percent sign',
  '&': 'Ampersand',
  "'": 'Apostrophe',
  '(': 'Left parenthesis',
  ')': 'Right parenthesis',
  '*': 'Asterisk',
  '+': 'Plus sign',
  ',': 'Comma',
  '-': 'Hyphen-minus',
  '.': 'Period (full stop)',
  '/': 'Slash (solidus)',
  ':': 'Colon',
  ';': 'Semicolon',
  '<': 'Less-than sign',
  '=': 'Equals sign',
  '>': 'Greater-than sign',
  '?': 'Question mark',
  '@': 'At sign (commercial at)',
  '[': 'Left square bracket',
  '\\': 'Backslash (reverse solidus)',
  ']': 'Right square bracket',
  '^': 'Caret (circumflex accent)',
  _: 'Underscore (low line)',
  '`': 'Backtick (grave accent)',
  '{': 'Left curly bracket',
  '|': 'Vertical bar (vertical line)',
  '}': 'Right curly bracket',
  '~': 'Tilde',
}

const DIGITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

function describe(char) {
  if (/[A-Z]/.test(char)) return `Capital letter ${char}`
  if (/[a-z]/.test(char)) return `Small letter ${char}`
  if (/[0-9]/.test(char)) return `Digit ${DIGITS[char]}`
  return SYMBOLS[char]
}

/** One row a character: codes in each base, the character (or abbreviation) and its name. */
export const ASCII_ROWS = Array.from({ length: 128 }, (_, code) => {
  const [abbreviation, name, escape] =
    code < 32
      ? CONTROL[code]
      : code === 127
        ? ['DEL', 'Delete']
        : [null, describe(String.fromCharCode(code))]
  return {
    code,
    hex: code.toString(16).toUpperCase().padStart(2, '0'),
    octal: code.toString(8).padStart(3, '0'),
    binary: code.toString(2).padStart(8, '0'),
    char: abbreviation ?? String.fromCharCode(code),
    control: abbreviation !== null,
    name,
    escape: escape ?? null,
  }
})

/**
 * The rows that match a query: the character itself, a decimal code, a hex
 * code (41, 0x41, \x41), 8 binary digits, an escape such as \n, or part of a name.
 */
export function filterRows(rows, query) {
  const text = query.trim()
  if (text === '') return rows
  const hex = text.replace(/^(0x|\\x|%)/i, '').toUpperCase()
  const lower = text.toLowerCase()
  return rows.filter(
    (row) =>
      (!row.control && row.char === query) ||
      String(row.code) === text ||
      row.hex === hex ||
      row.binary === text ||
      row.escape === text ||
      (text.length > 1 &&
        (row.name.toLowerCase().includes(lower) ||
          (row.control && row.char.toLowerCase() === lower))),
  )
}
