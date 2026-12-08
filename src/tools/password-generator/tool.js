import { ToolError } from '../../lib/tool-error.js'

export const outputLabel = 'Password'

const sets = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!#$%&()*+,-./:;<=>?@[]^_{|}~',
}

export const options = [
  { id: 'length', type: 'number', label: 'Length', default: 20, min: 4, max: 256, integer: true },
  { id: 'lowercase', type: 'switch', label: 'Lowercase (a–z)', default: true },
  { id: 'uppercase', type: 'switch', label: 'Uppercase (A–Z)', default: true },
  { id: 'digits', type: 'switch', label: 'Digits (0–9)', default: true },
  { id: 'symbols', type: 'switch', label: 'Symbols (!#$…)', default: true },
]

/** One character from each chosen set, the rest from all of them, then shuffled. */
export function generate(choice, random) {
  const chosen = Object.keys(sets).filter((name) => choice[name])
  if (chosen.length === 0) throw new ToolError('Choose at least one kind of character.')
  const all = chosen.map((name) => sets[name]).join('')
  const pick = (chars) => chars[random.int(chars.length)]
  const password = chosen.map((name) => pick(sets[name]))
  while (password.length < choice.length) password.push(pick(all))
  for (let i = password.length - 1; i > 0; i--) {
    const j = random.int(i + 1)
    ;[password[i], password[j]] = [password[j], password[i]]
  }
  return password.join('')
}

export const examples = [
  {
    options: { length: 20, lowercase: true, uppercase: true, digits: true, symbols: true },
    seed: 1,
    output: 'Z{Z0{as9B$x,++w=Ahjg',
    pattern: /^[!-~]{20}$/,
  },
  {
    options: { length: 8, lowercase: false, uppercase: false, digits: true, symbols: false },
    seed: 1,
    output: '33929616',
    pattern: /^\d{8}$/,
  },
]

export const invalid = [
  { options: { length: 20, lowercase: false, uppercase: false, digits: false, symbols: false } },
]
