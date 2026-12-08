import { convertLines } from '#lib/binary/radix.js'

const bases = [
  { value: '2', label: '2 (binary)' },
  { value: '3', label: '3' },
  { value: '4', label: '4' },
  { value: '5', label: '5' },
  { value: '6', label: '6' },
  { value: '7', label: '7' },
  { value: '8', label: '8 (octal)' },
  { value: '9', label: '9' },
  { value: '10', label: '10 (decimal)' },
  { value: '11', label: '11' },
  { value: '12', label: '12' },
  { value: '13', label: '13' },
  { value: '14', label: '14' },
  { value: '15', label: '15' },
  { value: '16', label: '16 (hex)' },
  { value: '17', label: '17' },
  { value: '18', label: '18' },
  { value: '19', label: '19' },
  { value: '20', label: '20' },
  { value: '21', label: '21' },
  { value: '22', label: '22' },
  { value: '23', label: '23' },
  { value: '24', label: '24' },
  { value: '25', label: '25' },
  { value: '26', label: '26' },
  { value: '27', label: '27' },
  { value: '28', label: '28' },
  { value: '29', label: '29' },
  { value: '30', label: '30' },
  { value: '31', label: '31' },
  { value: '32', label: '32' },
  { value: '33', label: '33' },
  { value: '34', label: '34' },
  { value: '35', label: '35' },
  { value: '36', label: '36' },
]

export const options = [
  { id: 'from', type: 'select', label: 'From base', data: bases, default: '10' },
  { id: 'to', type: 'select', label: 'To base', data: bases, default: '16' },
  { id: 'uppercase', type: 'switch', label: 'Uppercase letters', default: false },
]

export const run = (input, { from, to, uppercase }) =>
  convertLines(input, Number(from), Number(to), { uppercase })

export const examples = [
  { input: '255', output: 'ff' },
  { input: 'zz', options: { from: '36', to: '10' }, output: '1295' },
  { input: '777', options: { from: '8', to: '2', uppercase: false }, output: '111111111' },
  { input: '1295', options: { from: '10', to: '36', uppercase: true }, output: 'ZZ' },
]

export const invalid = ['12x', { input: '2', options: { from: '2' } }]
