import { INDENT_FIELD } from '#lib/data/json.js'
import { formatXml } from '#lib/data/xml.js'

export const inputLabel = 'XML'

export const options = [INDENT_FIELD]

const UNITS = { 2: '  ', 4: '    ', tab: '\t' }

export const run = (input, { indent }) => formatXml(input, UNITS[indent])

export const examples = [
  {
    input:
      '<?xml version="1.0"?><note id="7"><to>Ada</to><body>Hi &amp; bye</body><!-- sent --></note>',
    output:
      '<?xml version="1.0"?>\n<note id="7">\n  <to>Ada</to>\n  <body>Hi &amp; bye</body>\n  <!-- sent -->\n</note>',
  },
  {
    input: '<a><b/><c>x</c></a>',
    options: { indent: 'tab' },
    output: '<a>\n\t<b/>\n\t<c>x</c>\n</a>',
  },
]

export const invalid = ['<a><b></a>', '<a>x & y</a>']
