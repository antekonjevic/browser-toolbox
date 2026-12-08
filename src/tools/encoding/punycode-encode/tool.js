import { domainToAscii } from '#lib/text/punycode.js'

export const inputLabel = 'Domains'
export const outputLabel = 'Punycode'

export const run = (input) =>
  input
    .split('\n')
    .map((line) => (line.trim() ? domainToAscii(line) : ''))
    .join('\n')

export const examples = [
  { input: 'münchen.de', output: 'xn--mnchen-3ya.de' },
  { input: 'bücher.example\n例え.テスト', output: 'xn--bcher-kva.example\nxn--r8jz45g.xn--zckzah' },
]
