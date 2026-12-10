// The Enigma I of the German army and the M3 of the navy: three rotors out of
// eight, a reflector, ring settings and a plugboard.
import { ToolError } from '#toolkit/tool-error.js'

// Each rotor's wiring (what A to Z become on the way in) and the letters at
// which it lets its left neighbor step.
const ROTORS = {
  I: ['EKMFLGDQVZNTOWYHXUSPAIBRCJ', 'Q'],
  II: ['AJDKSIRUXBLHWTMCQGZNPYFVOE', 'E'],
  III: ['BDFHJLCPRTXVZNYEIWGAKMUSQO', 'V'],
  IV: ['ESOVPZJAYQUIRHXLNFTGKDCMWB', 'J'],
  V: ['VZBRGITYUPSDNHLXAWMJQOFECK', 'Z'],
  VI: ['JPGVOUMFYQBENHZRDKASXLICTW', 'ZM'],
  VII: ['NZJHGRCXMYSWBOUFAIVLPEKQDT', 'ZM'],
  VIII: ['FKQHTLXOCBJSPDZRAMEWNIUYGV', 'ZM'],
}

const REFLECTORS = {
  A: 'EJMZALYXVBWFCRQUONTSPIKHGD',
  B: 'YRUHQSLDPXNGOKMIEBFZCWVJAT',
  C: 'FVPJIAOYEDRZXWGCTKUQSBNMHL',
}

const number = (letter) => letter.toUpperCase().charCodeAt(0) - 65
const letter = (value) => String.fromCharCode(65 + value)
const wrap = (value) => ((value % 26) + 26) % 26

const rotorChoice = (id, label, standard) => ({
  id,
  type: 'select',
  label,
  data: Object.keys(ROTORS).map((name) => ({ value: name, label: name })),
  default: standard,
})

export const outputLabel = 'Result'

export const fields = [
  rotorChoice('left', 'Left rotor', 'I'),
  rotorChoice('middle', 'Middle rotor', 'II'),
  rotorChoice('right', 'Right rotor', 'III'),
  {
    id: 'reflector',
    type: 'segmented',
    label: 'Reflector',
    data: Object.keys(REFLECTORS).map((name) => ({ value: name, label: name })),
    default: 'B',
  },
  {
    id: 'rings',
    type: 'text',
    label: 'Ring settings',
    description: 'Three letters, or three numbers from 1 to 26.',
    default: 'AAA',
  },
  {
    id: 'positions',
    type: 'text',
    label: 'Start positions',
    description: 'The three letters in the windows before the first key is pressed.',
    default: 'AAA',
  },
  {
    id: 'plugboard',
    type: 'text',
    label: 'Plugboard pairs',
    description: 'Up to 13 pairs of letters, such as AV BS CG.',
    default: '',
    wide: true,
  },
  { id: 'message', type: 'textarea', label: 'Message', default: '', required: true, wide: true },
  { id: 'groups', type: 'switch', label: 'Groups of five letters', default: false },
]

/** Three wheel settings, written as letters (BUL) or as numbers (02 21 12). */
export function readSettings(text, name) {
  const letters = text.replace(/[\s,.-]/g, '')
  if (/^[A-Za-z]{3}$/.test(letters)) return Array.from(letters, number)
  const numbers = text.trim().split(/[\s,.-]+/)
  if (
    numbers.length === 3 &&
    numbers.every((one) => /^\d{1,2}$/.test(one) && one >= 1 && one <= 26)
  ) {
    return numbers.map((one) => Number(one) - 1)
  }
  throw new ToolError(`${name} are three letters such as AAA, or three numbers from 1 to 26.`)
}

/** The plugboard as a table: what each letter becomes. */
export function readPlugboard(text) {
  const table = Array.from({ length: 26 }, (_, i) => i)
  const pairs = text
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
  const used = new Set()
  for (const pair of pairs) {
    if (!/^[A-Za-z]{2}$/.test(pair)) {
      throw new ToolError(`“${pair}” is not a plugboard pair. Write two letters, such as AV.`)
    }
    const [a, b] = Array.from(pair, number)
    if (a === b || used.has(a) || used.has(b)) {
      throw new ToolError(
        `A letter can be plugged only once; look at the pair ${pair.toUpperCase()}.`,
      )
    }
    used.add(a).add(b)
    table[a] = b
    table[b] = a
  }
  return table
}

function makeRotor(name) {
  const [wiring, notches] = ROTORS[name]
  const forward = Array.from(wiring, number)
  const backward = []
  forward.forEach((to, from) => {
    backward[to] = from
  })
  return { forward, backward, notches: Array.from(notches, number) }
}

/**
 * Types `text` on the machine. Returns the result and the letters in the
 * windows afterwards. Characters other than A to Z pass through unchanged and
 * do not move the rotors.
 */
export function encipher(text, { rotors, reflector, rings, positions, plugs }) {
  const wheels = rotors.map(makeRotor)
  const mirror = Array.from(REFLECTORS[reflector], number)
  // Left, middle, right.
  const at = [...positions]
  const onNotch = (i) => wheels[i].notches.includes(at[i])
  const turn = (i) => {
    at[i] = (at[i] + 1) % 26
  }
  const through = (i, table, value) => {
    const shift = at[i] - rings[i]
    return wrap(table[wrap(value + shift)] - shift)
  }

  let result = ''
  for (const char of text) {
    if (!/^[A-Za-z]$/.test(char)) {
      result += char
      continue
    }
    // The rotors step before the current flows. A middle rotor on its notch
    // steps itself together with the left one (the double step).
    if (onNotch(1)) {
      turn(0)
      turn(1)
    } else if (onNotch(2)) {
      turn(1)
    }
    turn(2)

    let value = plugs[number(char)]
    for (const i of [2, 1, 0]) value = through(i, wheels[i].forward, value)
    value = mirror[value]
    for (const i of [0, 1, 2]) value = through(i, wheels[i].backward, value)
    result += letter(plugs[value])
  }
  return { text: result, positions: at.map(letter).join('') }
}

export function build({
  left,
  middle,
  right,
  reflector,
  rings,
  positions,
  plugboard,
  message,
  groups,
}) {
  const rotors = [left, middle, right]
  if (new Set(rotors).size < 3) {
    throw new ToolError('Each rotor is in the box once: choose three different rotors.')
  }
  const { text } = encipher(message, {
    rotors,
    reflector,
    rings: readSettings(rings, 'The ring settings'),
    positions: readSettings(positions, 'The start positions'),
    plugs: readPlugboard(plugboard),
  })
  if (!groups) return text
  return (text.replace(/[^A-Z]/g, '').match(/.{1,5}/g) ?? []).join(' ')
}

export const examples = [
  { values: { message: 'Hello, world!' }, output: 'ILBDA, AMTAZ!' },
  // The example of the 1930 instruction manual.
  {
    values: {
      left: 'II',
      middle: 'I',
      right: 'III',
      reflector: 'A',
      rings: '24 13 22',
      positions: 'ABL',
      plugboard: 'AM FI NV PS TU WZ',
      message:
        'GCDSE AHUGW TQGRK VLFGX UCALX VYMIG MMNMF DXTGN VHVRM MEVOU YFZSL RHDRR XFJWC FHUHM UNZEF RDISI KBGPM YVXUZ',
      groups: true,
    },
    output:
      'FEIND LIQEI NFANT ERIEK OLONN EBEOB AQTET XANFA NGSUE DAUSG ANGBA ERWAL DEXEN DEDRE IKMOS TWAER TSNEU STADT',
  },
  // A message of the battleship Scharnhorst, December 1943, on an M3.
  {
    values: {
      left: 'III',
      middle: 'VI',
      right: 'VIII',
      rings: 'AHM',
      positions: 'UZV',
      plugboard: 'an ez hk ij lr mq ot pv sw ux',
      message:
        'YKAE NZAP MSCH ZBFO CUVM RMDP YCOF HADZ IZME FXTH FLOL PZLF GGBO TGOX GRET DWTJ IQHL MXVJ WKZU ASTR',
    },
    output:
      'STEU EREJ TANA FJOR DJAN STAN DORT QUAA ACCC VIER NEUN NEUN ZWOF AHRT ZWON ULSM XXSC HARN HORS THCO',
  },
]

export const invalid = [
  { values: { message: 'A', middle: 'I' } },
  { values: { message: 'A', rings: 'AB' } },
  { values: { message: 'A', positions: '0 1 2' } },
  { values: { message: 'A', plugboard: 'ABC' } },
  { values: { message: 'A', plugboard: 'AB AC' } },
  { values: { message: 'A', plugboard: 'AA' } },
]
