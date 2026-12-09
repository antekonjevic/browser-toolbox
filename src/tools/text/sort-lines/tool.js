import { splitLines } from '#lib/text/lines.js'

export const inputLabel = 'Lines'
export const outputLabel = 'Sorted lines'

export const options = [
  {
    id: 'order',
    type: 'select',
    label: 'Order',
    data: [
      { value: 'az', label: 'A to Z' },
      { value: 'za', label: 'Z to A' },
      { value: 'short', label: 'Shortest first' },
      { value: 'long', label: 'Longest first' },
      { value: 'small', label: 'By the number in the line, smallest first' },
      { value: 'large', label: 'By the number in the line, largest first' },
    ],
    default: 'az',
  },
  { id: 'ignoreCase', type: 'switch', label: 'Ignore capitals', default: true },
  { id: 'removeEmpty', type: 'switch', label: 'Remove empty lines', default: true },
]

/** The first number in a line ("12 apples", "$3.50", "-4"), or nothing. */
function numberIn(line) {
  const match = /-?\d[\d,]*(\.\d+)?/.exec(line)
  return match ? Number(match[0].replace(/,/g, '')) : undefined
}

export function run(input, { order, ignoreCase, removeEmpty }) {
  let lines = splitLines(input)
  if (removeEmpty) lines = lines.filter((line) => line.trim() !== '')
  // Numbers inside text sort by value: "item 2" comes before "item 10".
  const collator = new Intl.Collator('en', {
    numeric: true,
    sensitivity: ignoreCase ? 'accent' : 'variant',
  })
  const byText = (a, b) => collator.compare(a, b)
  const byLength = (a, b) => a.length - b.length || byText(a, b)
  const byNumber = (a, b) => {
    const [first, second] = [numberIn(a), numberIn(b)]
    // Lines without a number go last, in alphabetical order.
    if (first === undefined || second === undefined) {
      return (first === undefined) - (second === undefined) || byText(a, b)
    }
    return (order === 'large' ? second - first : first - second) || byText(a, b)
  }
  const compare = {
    az: byText,
    za: (a, b) => byText(b, a),
    short: byLength,
    long: (a, b) => byLength(b, a),
    small: byNumber,
    large: byNumber,
  }[order]
  return lines.sort(compare).join('\n')
}

export const examples = [
  { input: 'pear\nApple\nbanana\n\ncherry', output: 'Apple\nbanana\ncherry\npear' },
  { input: 'item 10\nitem 2\nItem 1', options: { order: 'za' }, output: 'item 10\nitem 2\nItem 1' },
  { input: 'ccc\na\nbb\naa', options: { order: 'short' }, output: 'a\naa\nbb\nccc' },
  { input: 'ccc\na\nbb', options: { order: 'long' }, output: 'ccc\nbb\na' },
  {
    input: '12 apples\n3.5 pears\nno number\n1,200 plums\nalso none\n-4 debts',
    options: { order: 'small' },
    output: '-4 debts\n3.5 pears\n12 apples\n1,200 plums\nalso none\nno number',
  },
  {
    input: '$5 tea\n$12 lunch\nfree water\n$5 coffee',
    options: { order: 'large' },
    output: '$12 lunch\n$5 coffee\n$5 tea\nfree water',
  },
  { input: 'b\n\na\nB', options: { ignoreCase: false, removeEmpty: false }, output: '\na\nb\nB' },
]
