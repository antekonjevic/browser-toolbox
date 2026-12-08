import { removeAccents } from '../../lib/accents.js'

export const run = (input) => removeAccents(input)

export const examples = [
  { input: 'Crème brûlée in São Paulo', output: 'Creme brulee in Sao Paulo' },
  { input: 'Łódź, Øresund, Straße', output: 'Lodz, Oresund, Strasse' },
]
