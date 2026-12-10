import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('hex', 'oklch')

export const examples = [
  {
    input: '#ff8800\n#1c7ed6\n#336699\n\n#000',
    output:
      'oklch(74.42% 0.18117 56.46)\noklch(58.56% 0.15914 251.26)\noklch(49.93% 0.09866 250.43)\n\noklch(0% 0 0)',
  },
  {
    input: 'FF880080\n#abcd\n#fff;',
    options: { lightness: 'number' },
    output: 'oklch(0.7442 0.18117 56.46 / 0.5)\noklch(0.7844 0.03067 248.22 / 0.867)\noklch(1 0 0)',
  },
  {
    input: '#808080\n#ff0080',
    output: 'oklch(59.99% 0 0)\noklch(64.53% 0.26034 2.47)',
  },
]

export const invalid = ['orange', '#ff880', '#ff8800\n#gg0000', 'rgb(255, 136, 0)']
