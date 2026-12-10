import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('oklch', 'hex')

export const examples = [
  {
    input:
      'oklch(74.42% 0.18117 56.46)\noklch(58.56% 0.15914 251.26)\n0.4993 0.09866 250.43\n\noklch(0% 0 0)',
    output: '#ff8800\n#1c7ed6\n#336699\n\n#000000',
  },
  {
    input: 'oklch(74.42% 0.18117 56.46 / 0.5)\noklch(70% 0.4 150)\noklch(100% 0 0);',
    options: { upper: true },
    output: '#FF880080\n#00BE58 /* outside sRGB: the nearest color */\n#FFFFFF',
  },
  {
    input: 'oklch(90% 0.3 30)\noklch(59.99% 0 0)',
    options: { mark: false },
    output: '#ffd2c9\n#808080',
  },
]

export const invalid = [
  'orange',
  'oklch(120% 0.1 50)',
  'oklch(75% -0.1 50)',
  'oklch(75% 0.17 62)\n#ff8800',
]
