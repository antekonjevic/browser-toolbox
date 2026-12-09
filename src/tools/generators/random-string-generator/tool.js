import { randomString } from '#lib/crypto/ids.js'

export const outputLabel = 'Strings'

const SETS = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!#$%&()*+,-./:;<=>?@[]^_{|}~',
}

export const options = [
  { id: 'length', type: 'number', label: 'Length', default: 16, min: 1, max: 1024, integer: true },
  { id: 'count', type: 'number', label: 'How many', default: 1, min: 1, max: 100, integer: true },
  { id: 'lowercase', type: 'switch', label: 'Lowercase (a–z)', default: true },
  { id: 'uppercase', type: 'switch', label: 'Uppercase (A–Z)', default: true },
  { id: 'digits', type: 'switch', label: 'Digits (0–9)', default: true },
  { id: 'symbols', type: 'switch', label: 'Symbols (!#$…)', default: false },
  { id: 'custom', type: 'text', label: 'Or only these characters', default: '' },
]

/** Every character is picked evenly from the chosen sets, or from the custom list. */
export function generate({ length, count, custom, ...sets }, random) {
  const alphabet = custom
    ? [...new Set(custom)].join('')
    : Object.keys(SETS)
        .filter((name) => sets[name])
        .map((name) => SETS[name])
        .join('')
  return Array.from({ length: count }, () => randomString(random, alphabet, length)).join('\n')
}

export const examples = [
  { options: { length: 16 }, seed: 1, output: 'TZvO8ROnmCamFQ07', pattern: /^[A-Za-z0-9]{16}$/ },
  {
    options: { length: 8, count: 3, custom: 'ACGT' },
    seed: 1,
    output: 'CCTAATGC\nAAGATAGC\nAGACGCAC',
    pattern: /^([ACGT]{8}(\n|$)){3}/,
  },
  {
    options: { length: 12, lowercase: false, digits: false, symbols: true },
    seed: 1,
    output: '.>D$)F=|-E}}',
    pattern: /^[A-Z!#-/:-@[\]^_{|}~]{12}$/,
  },
]

export const invalid = [
  { options: { lowercase: false, uppercase: false, digits: false, symbols: false } },
]
