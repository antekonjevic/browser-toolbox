import { cssToScss } from '#lib/markup/css-scss.js'
import { INDENT_FIELD } from '#lib/data/json.js'

export const inputLabel = 'CSS'
export const outputLabel = 'SCSS'

export const options = [INDENT_FIELD]

const UNITS = { 2: '  ', 4: '    ', tab: '\t' }

export const run = (input, { indent }) => cssToScss(input, UNITS[indent])

export const examples = [
  {
    input:
      '.card { padding: 16px; border: 1px solid #ddd; }\n.card .title { font-weight: 600; }\n.card .title:hover { color: #2563eb; }\n.card > a { text-decoration: none; }\n.card:hover { border-color: #999; }\n\n@media (min-width: 640px) {\n  .card { padding: 24px; }\n  .card .title { font-size: 20px; }\n}',
    output:
      '.card {\n  padding: 16px;\n  border: 1px solid #ddd;\n\n  .title {\n    font-weight: 600;\n\n    &:hover {\n      color: #2563eb;\n    }\n  }\n\n  > a {\n    text-decoration: none;\n  }\n\n  &:hover {\n    border-color: #999;\n  }\n}\n\n@media (min-width: 640px) {\n  .card {\n    padding: 24px;\n\n    .title {\n      font-size: 20px;\n    }\n  }\n}',
  },
  {
    input:
      'nav ul li a { color: inherit }\nnav ul li a.active::after { content: "" }\nnav ul li span { opacity: .5 }',
    options: {
      indent: '4',
    },
    output:
      'nav ul li {\n    a {\n        color: inherit;\n\n        &.active::after {\n            content: "";\n        }\n    }\n\n    span {\n        opacity: .5;\n    }\n}',
  },
]

export const invalid = ['a { color: red', 'a { color red }']
