import { cssToJs } from '#lib/markup/css-js.js'

export const inputLabel = 'CSS'
export const outputLabel = 'JavaScript'

export const run = (input) => cssToJs(input)

export const examples = [
  {
    input:
      '.button {\n  display: inline-flex;\n  padding: 8px 16px;\n  font-size: 14px;\n  line-height: 1.5;\n  background-color: #2563eb;\n  -webkit-font-smoothing: antialiased;\n}\n\n.button:hover {\n  background-color: #1d4ed8;\n}\n\n@media (min-width: 640px) {\n  .button {\n    padding: 10px 20px;\n  }\n}',
    output:
      "const styles = {\n  '.button': {\n    display: 'inline-flex',\n    padding: '8px 16px',\n    fontSize: '14px',\n    lineHeight: 1.5,\n    backgroundColor: '#2563eb',\n    WebkitFontSmoothing: 'antialiased',\n  },\n  '.button:hover': {\n    backgroundColor: '#1d4ed8',\n  },\n  '@media (min-width: 640px)': {\n    '.button': {\n      padding: '10px 20px',\n    },\n  },\n}",
  },
  {
    input: 'color: #333; margin: 0 auto; z-index: 10; --gap: 4px',
    output:
      "const styles = {\n  color: '#333',\n  margin: '0 auto',\n  zIndex: 10,\n  '--gap': '4px',\n}",
  },
]

export const invalid = ['a { color: red', 'a { color red }']
