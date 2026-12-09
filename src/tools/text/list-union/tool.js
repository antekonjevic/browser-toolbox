import { LIST_FIELDS, combineLists } from '#lib/text/sets.js'

export const outputLabel = 'In either list'

export const fields = LIST_FIELDS

export const build = (values) => combineLists('union', values)

export const examples = [
  {
    values: { first: 'apple\nbanana\ncherry\napple', second: 'banana\ndate\nCherry' },
    output: 'apple\nbanana\ncherry\ndate\nCherry',
  },
  {
    values: {
      first: 'apple\nbanana\ncherry',
      second: 'Date\nBANANA\n  cherry  \n\napricot',
      ignoreCase: true,
      sort: true,
    },
    output: 'apple\napricot\nbanana\ncherry\nDate',
  },
]
