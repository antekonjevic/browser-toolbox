export const inputLabel = 'Text'
export const outputLabel = 'Leet speak'

const BASIC = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7' }
const ADVANCED = { ...BASIC, b: '8', g: '9', i: '!', l: '1', z: '2' }
const EXTREME = {
  a: '/-\\',
  b: '|3',
  c: '(',
  d: '|)',
  e: '3',
  f: '|=',
  g: '9',
  h: '|-|',
  i: '!',
  j: '_|',
  k: '|<',
  l: '1',
  m: '|\\/|',
  n: '|\\|',
  o: '0',
  p: '|*',
  q: '(,)',
  r: '|2',
  s: '$',
  t: '7',
  u: '|_|',
  v: '\\/',
  w: '\\/\\/',
  x: '><',
  y: '`/',
  z: '2',
}
const LEVELS = { basic: BASIC, advanced: ADVANCED, extreme: EXTREME }

export const options = [
  {
    id: 'level',
    type: 'select',
    label: 'Level',
    data: [
      { value: 'basic', label: 'Basic: l33t 5p34k' },
      { value: 'advanced', label: 'Advanced: more letters become digits' },
      { value: 'extreme', label: 'Extreme: every letter becomes symbols' },
    ],
    default: 'basic',
  },
]

export function run(input, { level }) {
  const letters = LEVELS[level]
  return input.replace(/[a-z]/gi, (letter) => letters[letter.toLowerCase()] ?? letter)
}

export const examples = [
  { input: 'Leet speak is not that hard to read.', output: 'L337 5p34k 15 n07 7h47 h4rd 70 r34d.' },
  { input: 'Big lazy zebra', options: { level: 'advanced' }, output: '8!9 142y 238r4' },
  {
    input: 'Hack the planet',
    options: { level: 'extreme' },
    output: '|-|/-\\(|< 7|-|3 |*1/-\\|\\|37',
  },
]
