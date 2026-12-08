import { caesarEncode } from '../../lib/caesar.js'

export const options = [
  { id: 'shift', type: 'number', label: 'Shift', default: 3, min: 1, max: 25, integer: true },
]

export const run = (input, { shift }) => caesarEncode(input, shift)

export const examples = [
  { input: 'Hello, World!', output: 'Khoor, Zruog!' },
  { input: 'Attack at dawn', options: { shift: 13 }, output: 'Nggnpx ng qnja' },
]
