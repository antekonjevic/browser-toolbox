import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('hsl', 'oklch')

export const examples = [
  {
    input: 'hsl(32, 100%, 50%)\nhsl(208.4, 76.9%, 47.5%)\n210 50 40\n\nhsl(0, 0%, 0%)',
    output:
      'oklch(74.42% 0.18117 56.46)\noklch(58.6% 0.15938 251.28)\noklch(49.93% 0.09866 250.43)\n\noklch(0% 0 0)',
  },
  {
    input: 'hsla(32, 100%, 50%, 0.5)\nhsl(0.5turn 100% 50% / 50%)\nhsl(0 0% 100%);',
    options: { lightness: 'number' },
    output: 'oklch(0.7442 0.18117 56.46 / 0.5)\noklch(0.9054 0.15455 194.77 / 0.5)\noklch(1 0 0)',
  },
  {
    input: 'hsl(0, 0%, 50.2%)\nhsl(-30, 100%, 50%)',
    output: 'oklch(59.99% 0 0)\noklch(64.52% 0.26021 2.63)',
  },
]

export const invalid = ['orange', 'hsl(32, 120%, 50%)', '32, 100', 'hsl(32, 100%, 50%)\n#ff8800']
