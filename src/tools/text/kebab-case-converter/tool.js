import { cobolCase, kebabCase, trainCase } from '#lib/text/case.js'
import { mapLines } from '#lib/text/lines.js'

export const inputLabel = 'Names or phrases (one per line)'
export const outputLabel = 'kebab-case'

const STYLES = { kebab: kebabCase, train: trainCase, cobol: cobolCase }

export const options = [
  {
    id: 'style',
    type: 'segmented',
    label: 'Capitals',
    data: [
      { value: 'kebab', label: 'kebab-case' },
      { value: 'train', label: 'Train-Case' },
      { value: 'cobol', label: 'COBOL-CASE' },
    ],
    default: 'kebab',
  },
]

export const run = (input, { style }) => mapLines(input, (line) => STYLES[style](line))

export const examples = [
  {
    input: 'backgroundColor\nuser_first_name\nMy Blog Post',
    output: 'background-color\nuser-first-name\nmy-blog-post',
  },
  {
    input: 'contentType\nx requested with',
    options: { style: 'train' },
    output: 'Content-Type\nX-Requested-With',
  },
  { input: 'recordCount', options: { style: 'cobol' }, output: 'RECORD-COUNT' },
]
