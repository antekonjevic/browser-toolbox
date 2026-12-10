import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('hsl', 'hex')

export const examples = [
  {
    input: 'hsl(32, 100%, 50%)\nhsl(208.4, 76.9%, 47.5%)\n210 50 40\n\nhsl(0, 0%, 0%)',
    output: '#ff8800\n#1c7ed6\n#336699\n\n#000000',
  },
  {
    input: 'hsla(32, 100%, 50%, 0.5)\nhsl(0.5turn 100% 50% / 50%)\nhsl(0 0% 100%);',
    options: { upper: true },
    output: '#FF880080\n#00FFFF80\n#FFFFFF',
  },
  {
    input: 'hsl(0, 0%, 50.2%)\nhsl(-30, 100%, 50%)',
    output: '#808080\n#ff0080',
  },
]

export const invalid = ['orange', 'hsl(32, 120%, 50%)', '32, 100', 'hsl(32, 100%, 50%)\n#ff8800']
