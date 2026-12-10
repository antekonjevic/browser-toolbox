import { EFF_WORDS } from '#lib/crypto/eff-wordlist.js'

export const outputLabel = 'Passphrase'

const SEPARATORS = { hyphen: '-', space: ' ', dot: '.', underscore: '_', none: '' }

export const options = [
  { id: 'words', type: 'number', label: 'Words', default: 6, min: 3, max: 20, integer: true },
  {
    id: 'separator',
    type: 'select',
    label: 'Between words',
    data: [
      { value: 'hyphen', label: 'Hyphen (-)' },
      { value: 'space', label: 'Space' },
      { value: 'dot', label: 'Dot (.)' },
      { value: 'underscore', label: 'Underscore (_)' },
      { value: 'none', label: 'Nothing' },
    ],
    default: 'hyphen',
  },
  { id: 'capitalize', type: 'switch', label: 'Capitalize each word', default: false },
  { id: 'number', type: 'switch', label: 'Add a number', default: false },
]

const capital = (word) => word[0].toUpperCase() + word.slice(1)

/** Words picked evenly from the list; the optional digit goes after one of them. */
export function generate({ words, separator, capitalize, number }, random) {
  const picked = Array.from({ length: words }, () => {
    const word = EFF_WORDS[random.int(EFF_WORDS.length)]
    return capitalize ? capital(word) : word
  })
  if (number) picked[random.int(words)] += random.int(10)
  return picked.join(SEPARATORS[separator])
}

export const examples = [
  {
    options: { words: 6 },
    seed: 1,
    output: 'fedora-tinsel-elite-smirk-darkish-sulfite',
    pattern: /^[a-z]+(-[a-z]+){5,}$/,
  },
  {
    options: { words: 4, separator: 'space', capitalize: true, number: true },
    seed: 1,
    output: 'Fedora3 Tinsel Elite Smirk',
    pattern: /^([A-Z][a-z-]+\d? ){3}[A-Z][a-z-]+\d?$/,
  },
  {
    options: { words: 3, separator: 'none' },
    seed: 2,
    output: 'slickpushcartjoystick',
    pattern: /^[a-z-]+$/,
  },
]
