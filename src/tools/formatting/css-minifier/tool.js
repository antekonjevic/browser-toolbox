import { minifyCss } from '#lib/markup/css.js'

export const inputLabel = 'CSS'
export const outputLabel = 'Minified CSS'

export const run = (input) => minifyCss(input)

export const examples = [
  {
    input:
      '/* Buttons */\n.button,\n.link > a {\n  color: #fff;\n  margin: 0 auto !important;\n}\n\n@media (min-width: 600px) {\n  .button { padding: 4px 8px; }\n}',
    output:
      '.button,.link>a{color:#fff;margin:0 auto!important}@media (min-width:600px){.button{padding:4px 8px}}',
  },
  {
    input: '/*! MIT licence */\nbody { font: 16px/1.5 "Helvetica Neue", sans-serif; }',
    output: '/*! MIT licence */body{font:16px/1.5 "Helvetica Neue",sans-serif}',
  },
]

export const invalid = ['a { color: red', 'a { color: "red }']
