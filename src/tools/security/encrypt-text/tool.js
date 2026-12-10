import { encryptText } from '#lib/crypto/text-cipher.js'
import { onlyLatest } from '#toolkit/latest.js'

export const fields = [
  { id: 'text', type: 'textarea', label: 'Text', default: '', required: true, rows: 5 },
  {
    id: 'password',
    type: 'password',
    label: 'Password',
    description: 'Whoever has it can read the text',
    default: '',
    required: true,
  },
]

export const outputLabel = 'Encrypted text'

// Every run has a new random salt and nonce, so the same text never looks the same twice.
export const again = 'Encrypt again'

// Making the key takes a moment by design, and typing starts a run for every keystroke.
export const build = onlyLatest(({ text, password }, random) => encryptText(text, password, random))

export const examples = [
  {
    values: {
      text: 'Meet me at the old bridge at nine.',
      password: 'correct horse battery staple',
    },
    seed: 1,
    output:
      'AQAJJ8By8P05YHCwqb+A7VMeXuf81exACMvZp6s+ceumdsLLF93DnrrK7KvycevSK6clriEko8r3Oo/57B+FG1h5F5zjHWNvl7hyQ0JkekNbvdA=',
    pattern: /^AQAJJ8[A-Za-z0-9+/]+={0,2}$/,
  },
  {
    values: { text: 'Gr\u{fc}\u{df}e \u{1f44b}\nline two', password: 'p\u{e4}ssword' },
    seed: 2,
    output:
      'AQAJJ8B5gHK0bUdzeqNlwCxKgWMK10JhY+ksdUq/mZJC1UB3UF4jQ36NyaQiMGB9Y4iEi/NAdVvKR/86Mxvf/50gz+xn9A==',
    pattern: /^AQAJJ8[A-Za-z0-9+/]+={0,2}$/,
  },
  {
    values: { text: 'x', password: 'x' },
    seed: 3,
    output: 'AQAJJ8AmNfjgE6Nmcr4yg0V7Fexb0CgPYi2HDaZ0pj6Ln6dUlMH5CmLNpPB+WkVbcWk=',
    pattern: /^AQAJJ8[A-Za-z0-9+/]+={0,2}$/,
  },
]

export const invalid = [{ values: { text: 'Hello', password: '' } }]
