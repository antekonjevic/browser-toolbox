import { decryptText } from '#lib/crypto/text-cipher.js'
import { onlyLatest } from '#toolkit/latest.js'

export const fields = [
  {
    id: 'message',
    type: 'textarea',
    label: 'Encrypted text',
    description: 'As the Encrypt text tool gave it: letters, digits, + and /',
    default: '',
    required: true,
    rows: 5,
  },
  { id: 'password', type: 'password', label: 'Password', default: '', required: true },
]

export const outputLabel = 'Text'

// Making the key takes a moment by design, and typing starts a run for every keystroke.
export const build = onlyLatest(({ message, password }) => decryptText(message, password))

export const examples = [
  {
    values: {
      message:
        'AQAJJ8By8P05YHCwqb+A7VMeXuf81exACMvZp6s+ceumdsLLF93DnrrK7KvycevSK6clriEko8r3Oo/57B+FG1h5F5zjHWNvl7hyQ0JkekNbvdA=',
      password: 'correct horse battery staple',
    },
    output: 'Meet me at the old bridge at nine.',
  },
  {
    values: {
      message:
        'AQAJJ8B5gHK0bUdzeqNlwCxKgWMK10JhY+ksdUq/mZJC1UB3UF4jQ36NyaQiMGB9Y4iEi/NAdVvKR/86Mxvf/50gz+xn9A==',
      password: 'p\u{e4}ssword',
    },
    output: 'Gr\u{fc}\u{df}e \u{1f44b}\nline two',
  },
  {
    values: {
      message: 'AQAJJ8AmNfjgE6Nmcr4yg0V7Fexb0CgPYi2HDaZ0pj6Ln6dUlMH5CmLNpPB+WkVbcWk=',
      password: 'x',
    },
    output: 'x',
  },
]

export const invalid = [
  { values: { message: 'hello there!', password: 'x' } },
  { values: { message: 'AQAJJ8A=', password: 'x' } },
]
