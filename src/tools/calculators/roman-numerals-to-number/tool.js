// Roman numerals as numbers, a numeral on each line.
import { fromRoman } from '#lib/math/roman.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'Roman numerals'
export const outputLabel = 'Numbers'

export const run = (input) => eachLine(input, (line) => String(fromRoman(line)))

export const examples = [
  { input: 'MMXXVI', output: '2026' },
  { input: 'MCMXCIV\nIV\nIX\nXL\nMMMCMXCIX', output: '1994\n4\n9\n40\n3999' },
  {
    input: 'I\u{305}V\u{305}\nX\u{305}I\u{305}V\u{305}D\nM\u{305}',
    output: '4000\n14500\n1000000',
  },
]

export const invalid = ['IIII', 'ABC', '2026', 'VX', 'IC', 'XIV\nIIX']
