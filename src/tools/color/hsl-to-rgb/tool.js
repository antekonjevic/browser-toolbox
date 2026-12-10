import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('hsl', 'rgb')

export const examples = [
  {
    input: 'hsl(32, 100%, 50%)\nhsl(208.4, 76.9%, 47.5%)\n210 50 40\n\nhsl(0, 0%, 0%)',
    output: 'rgb(255, 136, 0)\nrgb(28, 126, 214)\nrgb(51, 102, 153)\n\nrgb(0, 0, 0)',
  },
  {
    input: 'hsla(32, 100%, 50%, 0.5)\nhsl(0.5turn 100% 50% / 50%)\nhsl(0 0% 100%);',
    options: { syntax: 'spaces' },
    output: 'rgb(255 136 0 / 0.5)\nrgb(0 255 255 / 0.5)\nrgb(255 255 255)',
  },
  {
    input: 'hsl(0, 0%, 50.2%)\nhsl(-30, 100%, 50%)',
    output: 'rgb(128, 128, 128)\nrgb(255, 0, 128)',
  },
]

export const invalid = ['orange', 'hsl(32, 120%, 50%)', '32, 100', 'hsl(32, 100%, 50%)\n#ff8800']
