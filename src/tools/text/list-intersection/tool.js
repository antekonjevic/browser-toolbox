import { LIST_FIELDS, combineLists } from '#lib/text/sets.js'

export const outputLabel = 'In both lists'

export const fields = LIST_FIELDS

export const build = (values) => combineLists('intersection', values)

export const examples = [
  {
    values: { first: 'apple\nbanana\ncherry\napple', second: 'banana\ndate\nCherry' },
    output: 'banana',
  },
  {
    values: {
      first: 'apple\nbanana\ncherry',
      second: 'Date\nBANANA\n  cherry  \n\napricot',
      ignoreCase: true,
      sort: true,
    },
    output: 'banana\ncherry',
  },
]
