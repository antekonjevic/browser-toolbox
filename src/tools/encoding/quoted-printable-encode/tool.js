import { encodeQuotedPrintable } from '#lib/text/quoted-printable.js'

export const run = (input) => encodeQuotedPrintable(input)

export const examples = [
  { input: 'Café = 1€', output: 'Caf=C3=A9 =3D 1=E2=82=AC' },
  {
    input: 'Line with trailing space \nNext line',
    output: 'Line with trailing space=20\nNext line',
  },
]
