import { titleCase } from '#lib/text/case.js'
import { mapLines } from '#lib/text/lines.js'

export const inputLabel = 'Titles (one per line)'
export const outputLabel = 'Title case'

export const options = [
  { id: 'every', type: 'switch', label: 'Capitalize every word, small words too', default: false },
]

export const run = (input, { every }) => mapLines(input, (line) => titleCase(line, { every }))

export const examples = [
  {
    input: 'the lord of the rings: the return of the king\nHOW TO TRAIN YOUR DRAGON',
    output: 'The Lord of the Rings: The Return of the King\nHow to Train Your Dragon',
  },
  {
    input: 'a guide to the iPhone for NASA engineers',
    output: 'A Guide to the iPhone for NASA Engineers',
  },
  { input: 'the lord of the rings', options: { every: true }, output: 'The Lord Of The Rings' },
]
