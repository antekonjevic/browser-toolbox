import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('rgb', 'oklch')

export const examples = [
  {
    input: 'rgb(255, 136, 0)\nrgb(28, 126, 214)\n51 102 153\n\n0, 0, 0',
    output:
      'oklch(74.42% 0.18117 56.46)\noklch(58.56% 0.15914 251.26)\noklch(49.93% 0.09866 250.43)\n\noklch(0% 0 0)',
  },
  {
    input: 'rgba(255, 136, 0, 0.5)\nrgb(100% 53.33% 0% / 50%)\nrgb(255 255 255);',
    options: { lightness: 'number' },
    output: 'oklch(0.7442 0.18117 56.46 / 0.5)\noklch(0.7442 0.18118 56.45 / 0.5)\noklch(1 0 0)',
  },
  {
    input: '128, 128, 128\nrgb(255, 0, 128)',
    output: 'oklch(59.99% 0 0)\noklch(64.53% 0.26034 2.47)',
  },
]

export const invalid = ['orange', 'rgb(256, 0, 0)', '255, 136', 'rgb(255, 136, 0)\n#ff8800']
