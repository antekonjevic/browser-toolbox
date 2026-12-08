import { allShifts, caesarDecode } from '#lib/text/caesar.js'

export const options = [
  { id: 'shift', type: 'number', label: 'Shift', default: 3, min: 1, max: 25, integer: true },
  { id: 'all', type: 'switch', label: 'Try all shifts', default: false },
]

export const run = (input, { shift, all }) => (all ? allShifts(input) : caesarDecode(input, shift))

export const examples = [
  { input: 'Khoor, Zruog!', output: 'Hello, World!' },
  { input: 'Nggnpx ng qnja', options: { shift: 13 }, output: 'Attack at dawn' },
  {
    input: 'Ebiil',
    options: { all: true },
    output: [
      ' 1: Dahhk',
      ' 2: Czggj',
      ' 3: Byffi',
      ' 4: Axeeh',
      ' 5: Zwddg',
      ' 6: Yvccf',
      ' 7: Xubbe',
      ' 8: Wtaad',
      ' 9: Vszzc',
      '10: Uryyb',
      '11: Tqxxa',
      '12: Spwwz',
      '13: Rovvy',
      '14: Qnuux',
      '15: Pmttw',
      '16: Olssv',
      '17: Nkrru',
      '18: Mjqqt',
      '19: Lipps',
      '20: Khoor',
      '21: Jgnnq',
      '22: Ifmmp',
      '23: Hello',
      '24: Gdkkn',
      '25: Fcjjm',
    ].join('\n'),
  },
]
