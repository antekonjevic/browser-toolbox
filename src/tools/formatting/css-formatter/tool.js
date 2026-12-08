import { formatCss } from '#lib/markup/css.js'
import { INDENT_FIELD } from '#lib/data/json.js'

export const inputLabel = 'CSS'

export const options = [INDENT_FIELD]

const UNITS = { 2: '  ', 4: '    ', tab: '\t' }

export const run = (input, { indent }) => formatCss(input, UNITS[indent])

export const examples = [
  {
    input:
      '.button,.link>a{color:#fff;margin:0 auto!important}@media (min-width:600px){.button{padding:4px 8px}}',
    output:
      '.button,\n.link > a {\n  color: #fff;\n  margin: 0 auto !important;\n}\n\n@media (min-width: 600px) {\n  .button {\n    padding: 4px 8px;\n  }\n}',
  },
  {
    input: '/* Base */ body{font:16px/1.5 "Helvetica Neue",sans-serif}',
    options: { indent: '4' },
    output: '/* Base */\n\nbody {\n    font: 16px/1.5 "Helvetica Neue", sans-serif;\n}',
  },
]

export const invalid = ['a { color: red', 'a { color: "red }']
