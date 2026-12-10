import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('rgb', 'hsl')

export const examples = [
  {
    input: 'rgb(255, 136, 0)\nrgb(28, 126, 214)\n51 102 153\n\n0, 0, 0',
    output: 'hsl(32, 100%, 50%)\nhsl(208.4, 76.9%, 47.5%)\nhsl(210, 50%, 40%)\n\nhsl(0, 0%, 0%)',
  },
  {
    input: 'rgba(255, 136, 0, 0.5)\nrgb(100% 53.33% 0% / 50%)\nrgb(255 255 255);',
    options: { syntax: 'spaces' },
    output: 'hsl(32 100% 50% / 0.5)\nhsl(32 100% 50% / 0.5)\nhsl(0 0% 100%)',
  },
  {
    input: '128, 128, 128\nrgb(255, 0, 128)',
    output: 'hsl(0, 0%, 50.2%)\nhsl(329.9, 100%, 50%)',
  },
]

export const invalid = ['orange', 'rgb(256, 0, 0)', '255, 136', 'rgb(255, 136, 0)\n#ff8800']
