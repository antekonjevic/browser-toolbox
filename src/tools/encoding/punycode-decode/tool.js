import { domainToUnicode } from '#lib/text/punycode.js'

export const inputLabel = 'Punycode'
export const outputLabel = 'Domains'

export const run = (input) =>
  input
    .split('\n')
    .map((line) => (line.trim() ? domainToUnicode(line) : ''))
    .join('\n')

export const examples = [
  { input: 'xn--mnchen-3ya.de', output: 'münchen.de' },
  { input: 'xn--bcher-kva.example\nxn--r8jz45g.xn--zckzah', output: 'bücher.example\n例え.テスト' },
]

export const invalid = ['xn--mnchen-3y!.de', 'xn--99999a.com']
