import { base64ToBytes, bytesToBase64 } from '#lib/binary/base64.js'
import { parseBytes, utf8 } from '#lib/binary/bytes.js'
import { toHex } from '#lib/crypto/hash.js'
import { checkScrypt, scrypt } from '#lib/crypto/scrypt.js'
import { onlyLatest } from '#toolkit/latest.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Password'
export const outputLabel = 'scrypt hash'

const SALT_BYTES = 16
const number = (value) => value.toLocaleString('en-US')

export const options = [
  {
    id: 'salt',
    type: 'text',
    label: 'Salt',
    description: 'Empty: 16 new random bytes each time',
    default: '',
  },
  {
    id: 'saltFormat',
    type: 'select',
    label: 'Salt is written as',
    data: [
      { value: 'text', label: 'Text' },
      { value: 'hex', label: 'Hex' },
      { value: 'base64', label: 'Base64' },
    ],
    default: 'text',
  },
  {
    id: 'cost',
    type: 'select',
    label: 'Cost (N)',
    // The work area takes 128 × N × r bytes: 32 MB at 2^15 with r at 8. The page
    // starts there so that a phone answers quickly too; 2^17 is one choice away.
    data: Array.from({ length: 11 }, (_, index) => ({
      value: String(index + 10),
      label: `${number(2 ** (index + 10))} (2^${index + 10})`,
    })),
    default: '15',
  },
  { id: 'r', type: 'number', label: 'Block size (r)', default: 8, min: 1, max: 64, integer: true },
  { id: 'p', type: 'number', label: 'Parallelism (p)', default: 1, min: 1, max: 64, integer: true },
  {
    id: 'size',
    type: 'number',
    label: 'Hash length',
    default: 32,
    min: 1,
    max: 1024,
    integer: true,
    suffix: ' bytes',
  },
  {
    id: 'format',
    type: 'select',
    label: 'Output format',
    data: [
      { value: 'phc', label: 'PHC string ($scrypt$ln=\u{2026})' },
      { value: 'hex', label: 'Hex' },
      { value: 'base64', label: 'Base64' },
    ],
    default: 'phc',
  },
]

// With an empty salt every hash has a new random one: the button makes another.
export const again = 'Hash again'

const readSalt = { text: utf8, hex: (salt) => parseBytes(salt, 16), base64: base64ToBytes }
// The PHC string format writes Base64 without the padding at the end.
const bare = (bytes) => bytesToBase64(bytes).replace(/=+$/, '')

function write(format, { cost, r, p }, salt, hash, made) {
  if (format === 'phc') {
    return ['', 'scrypt', `ln=${cost},r=${r},p=${p}`, bare(salt), bare(hash)].join('$')
  }
  const encode = format === 'hex' ? toHex : bytesToBase64
  // A salt that was made here has to be kept with the hash, or the hash cannot be checked.
  return made ? `Salt: ${encode(salt)}\nHash: ${encode(hash)}` : encode(hash)
}

// A hash takes a while by design, and typing starts a run for every keystroke:
// only the last run of a burst starts, and a run that is under way stops as
// soon as a newer one has been asked for.
let latest = 0
const hash = onlyLatest(async (input, options, random, alive) => {
  const { salt, saltFormat, format, size, r, p } = options
  for (const [value, name] of [
    [r, 'the block size (r)'],
    [p, 'the parallelism (p)'],
    [size, 'the hash length'],
  ]) {
    if (value === undefined) throw new ToolError(`Enter ${name}.`)
  }
  const cost = Number(options.cost)
  const parameters = { n: 2 ** cost, r, p, size }
  checkScrypt(parameters)
  const given = readSalt[saltFormat](salt)
  const made = given.length === 0
  const saltBytes = made ? random.bytes(SALT_BYTES) : given
  const result = await scrypt(utf8(input), saltBytes, parameters, alive)
  return result === null ? '' : write(format, { cost, r, p }, saltBytes, result, made)
})

export function run(input, options, random) {
  const turn = ++latest
  return hash(input, options, random, () => turn === latest)
}

export const examples = [
  {
    input: 'correct horse battery staple',
    options: { cost: '14' },
    seed: 1,
    output:
      '$scrypt$ln=14,r=8,p=1$cvD9OWBwsKm/gO1THl7n/A$WAQ+CouRj0TQV4nAehEXG7xE50PFoB7F5msQO4av8pE',
    pattern: /^\$scrypt\$ln=14,r=8,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/,
  },
  // RFC 7914, section 12: the second and third test vectors.
  {
    input: 'password',
    options: { salt: 'NaCl', cost: '10', r: 8, p: 16, size: 64, format: 'hex' },
    seed: 1,
    output:
      'fdbabe1c9d3472007856e7190d01e9fe7c6ad7cbc8237830e77376634b3731622eaf30d92e22a3886ff109279d9830dac727afb94a83ee6d8360cbdfa2cc0640',
  },
  {
    input: 'pleaseletmein',
    options: { salt: 'SodiumChloride', cost: '14', size: 64, format: 'hex' },
    seed: 1,
    output:
      '7023bdcb3afd7348461c06cd81fd38ebfda8fbba904f8e3ea9b543f6545da1f2d5432955613f0fcf62d49705242a9af9e61e85dc0d651e40dfcf017b45575887',
  },
  {
    input: 'hunter2',
    options: { salt: '00112233445566778899aabbccddeeff', saltFormat: 'hex', cost: '12' },
    seed: 1,
    output:
      '$scrypt$ln=12,r=8,p=1$ABEiM0RVZneImaq7zN3u/w$nEo7jAoJUZ/tsqtTUaqW8l1950ya0G5Ma8jW5m29+hk',
  },
  {
    input: 'hunter2',
    options: {
      salt: 'ABEiM0RVZneImaq7zN3u/w==',
      saltFormat: 'base64',
      cost: '12',
      format: 'base64',
    },
    seed: 1,
    output: 'nEo7jAoJUZ/tsqtTUaqW8l1950ya0G5Ma8jW5m29+hk=',
  },
  {
    input: 'hunter2',
    options: { cost: '10', format: 'hex' },
    seed: 2,
    output: [
      'Salt: 798072b46d47737aa365c02c4a81630a',
      'Hash: dc27c2f9a546c1e2d2d6e33e83ca30cc1b13c0289df9f4d8532ecae93c14190a',
    ].join('\n'),
  },
  {
    input: 'hunter2',
    options: { cost: '10', size: 16, format: 'base64' },
    seed: 3,
    output: 'Salt: JjX44BOjZnK+MoNFexXsWw==\nHash: 0Y7HuRBQk9iey2SJQTB3lQ==',
  },
]

export const invalid = [
  { input: 'x', options: { cost: '10', r: undefined } },
  { input: 'x', options: { cost: '10', p: undefined } },
  { input: 'x', options: { cost: '10', size: undefined } },
  { input: 'x', options: { cost: '20', r: 8 } },
  { input: 'x', options: { cost: '10', salt: 'xyz', saltFormat: 'hex' } },
  { input: 'x', options: { cost: '10', salt: '!!!', saltFormat: 'base64' } },
]
