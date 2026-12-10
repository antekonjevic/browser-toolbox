import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('oklch', 'hsl')

export const examples = [
  {
    input:
      'oklch(74.42% 0.18117 56.46)\noklch(58.56% 0.15914 251.26)\n0.4993 0.09866 250.43\n\noklch(0% 0 0)',
    output: 'hsl(32, 100%, 50%)\nhsl(208.4, 76.9%, 47.4%)\nhsl(210, 50%, 40%)\n\nhsl(0, 0%, 0%)',
  },
  {
    input: 'oklch(74.42% 0.18117 56.46 / 0.5)\noklch(70% 0.4 150)\noklch(100% 0 0);',
    options: { syntax: 'spaces' },
    output:
      'hsl(32 100% 50% / 0.5)\nhsl(147.7 100% 37.2%) /* outside sRGB: the nearest color */\nhsl(0 75% 100%)',
  },
  {
    input: 'oklch(90% 0.3 30)\noklch(59.99% 0 0)',
    options: { mark: false },
    output: 'hsl(9.2, 100%, 89.5%)\nhsl(330, 0%, 50.2%)',
  },
]

export const invalid = [
  'orange',
  'oklch(120% 0.1 50)',
  'oklch(75% -0.1 50)',
  'oklch(75% 0.17 62)\n#ff8800',
]
