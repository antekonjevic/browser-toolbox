import { decodeQuotedPrintable } from '#lib/text/quoted-printable.js'

export const run = (input) => decodeQuotedPrintable(input)

export const examples = [
  { input: 'Caf=C3=A9 =3D 1=E2=82=AC', output: 'Café = 1€' },
  {
    input: 'A long line that was wrapped with a soft=\nbreak',
    output: 'A long line that was wrapped with a softbreak',
  },
]

export const invalid = ['=FF', '=C3']
