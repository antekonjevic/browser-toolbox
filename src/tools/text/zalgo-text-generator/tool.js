import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Text'
export const outputLabel = 'Zalgo text'

// The marks are picked at random: the button stacks them differently.
export const again = 'Generate again'

export const options = [
  {
    id: 'intensity',
    type: 'select',
    label: 'How wild',
    data: [
      { value: 'mild', label: 'Mild' },
      { value: 'normal', label: 'Normal' },
      { value: 'wild', label: 'Wild' },
    ],
    default: 'normal',
  },
  { id: 'up', type: 'switch', label: 'Marks above', default: true },
  { id: 'middle', type: 'switch', label: 'Marks through the middle', default: true },
  { id: 'down', type: 'switch', label: 'Marks below', default: true },
]

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

// Combining marks (U+0300 to U+036F) by where they sit on a letter.
const MARKS = {
  up: [
    ...range(0x300, 0x314),
    ...range(0x33d, 0x33f),
    0x346,
    ...range(0x34a, 0x34c),
    ...range(0x350, 0x352),
    0x357,
    0x35b,
    ...range(0x363, 0x36f),
  ],
  middle: [0x31b, 0x321, 0x322, 0x327, 0x328, ...range(0x334, 0x338)],
  down: [
    ...range(0x316, 0x319),
    ...range(0x31c, 0x320),
    ...range(0x323, 0x326),
    ...range(0x329, 0x333),
    ...range(0x339, 0x33c),
    0x345,
    ...range(0x347, 0x349),
    0x34d,
    0x34e,
    ...range(0x353, 0x356),
    0x359,
    0x35a,
  ],
}

// The fewest and the most marks on one letter: [above, middle, below].
const AMOUNTS = {
  mild: { up: [0, 2], middle: [0, 1], down: [0, 2] },
  normal: { up: [2, 5], middle: [0, 2], down: [2, 5] },
  wild: { up: [6, 12], middle: [1, 3], down: [6, 12] },
}

export function run(input, { intensity, ...places }, random) {
  const used = Object.keys(MARKS).filter((place) => places[place])
  if (used.length === 0) throw new ToolError('Turn on at least one kind of mark.')
  let result = ''
  for (const char of input) {
    result += char
    // Letters, digits and punctuation get marks; spaces and emoji stay clean.
    if (!/[\p{L}\p{N}\p{P}]/u.test(char)) continue
    for (const place of used) {
      const [fewest, most] = AMOUNTS[intensity][place]
      const amount = fewest + random.int(most - fewest + 1)
      for (let i = 0; i < amount; i++) {
        result += String.fromCodePoint(MARKS[place][random.int(MARKS[place].length)])
      }
    }
  }
  return result
}

export const examples = [
  {
    input: 'He comes',
    seed: 1,
    output:
      'H\u{313}\u{313}\u{302}\u{327}\u{335}\u{330}\u{326}\u{348}e\u{36f}\u{350}\u{32c}\u{33b}\u{339} c\u{300}\u{357}\u{302}\u{337}\u{328}\u{316}\u{32f}\u{332}\u{324}o\u{352}\u{302}\u{305}\u{364}\u{331}\u{32d}m\u{306}\u{300}\u{306}\u{350}\u{335}\u{337}\u{339}\u{316}\u{320}e\u{30e}\u{351}\u{308}\u{318}\u{319}\u{319}\u{354}s\u{351}\u{30e}\u{31e}\u{32c}\u{34e}',
    pattern: /^H\p{M}+e\p{M}+ c\p{M}+o\p{M}+m\p{M}+e\p{M}+s\p{M}+$/u,
  },
  {
    input: 'ok 👍',
    options: { intensity: 'wild', middle: false, down: false },
    seed: 2,
    output:
      'o\u{346}\u{36c}\u{310}\u{34c}\u{350}\u{300}\u{36d}\u{363}\u{357}\u{303}\u{304}k\u{312}\u{369}\u{310}\u{33d}\u{36b}\u{34c}\u{30c}\u{309}\u{352}\u{310}\u{307} 👍',
    pattern: /^o\p{M}{6,12}k\p{M}{6,12} 👍$/u,
  },
  {
    input: 'hi',
    options: { intensity: 'mild', up: false },
    seed: 3,
    output: 'h\u{31d}\u{325}i\u{319}\u{326}',
    pattern: /^h\p{M}{0,3}i\p{M}{0,3}$/u,
  },
]

export const invalid = [{ input: 'text', options: { up: false, middle: false, down: false } }]
