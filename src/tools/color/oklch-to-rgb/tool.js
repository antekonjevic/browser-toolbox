import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('oklch', 'rgb')

export const examples = [
  {
    input:
      'oklch(74.42% 0.18117 56.46)\noklch(58.56% 0.15914 251.26)\n0.4993 0.09866 250.43\n\noklch(0% 0 0)',
    output: 'rgb(255, 136, 0)\nrgb(28, 126, 214)\nrgb(51, 102, 153)\n\nrgb(0, 0, 0)',
  },
  {
    input: 'oklch(74.42% 0.18117 56.46 / 0.5)\noklch(70% 0.4 150)\noklch(100% 0 0);',
    options: { syntax: 'spaces' },
    output:
      'rgb(255 136 0 / 0.5)\nrgb(0 190 88) /* outside sRGB: the nearest color */\nrgb(255 255 255)',
  },
  {
    input: 'oklch(90% 0.3 30)\noklch(59.99% 0 0)',
    options: { mark: false },
    output: 'rgb(255, 210, 201)\nrgb(128, 128, 128)',
  },
]

export const invalid = [
  'orange',
  'oklch(120% 0.1 50)',
  'oklch(75% -0.1 50)',
  'oklch(75% 0.17 62)\n#ff8800',
]
