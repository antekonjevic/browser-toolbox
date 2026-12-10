import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('rgb', 'hex')

export const examples = [
  {
    input: 'rgb(255, 136, 0)\nrgb(28, 126, 214)\n51 102 153\n\n0, 0, 0',
    output: '#ff8800\n#1c7ed6\n#336699\n\n#000000',
  },
  {
    input: 'rgba(255, 136, 0, 0.5)\nrgb(100% 53.33% 0% / 50%)\nrgb(255 255 255);',
    options: { upper: true },
    output: '#FF880080\n#FF880080\n#FFFFFF',
  },
  {
    input: '128, 128, 128\nrgb(255, 0, 128)',
    output: '#808080\n#ff0080',
  },
]

export const invalid = ['orange', 'rgb(256, 0, 0)', '255, 136', 'rgb(255, 136, 0)\n#ff8800']
