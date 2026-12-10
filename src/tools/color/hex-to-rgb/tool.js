import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('hex', 'rgb')

export const examples = [
  {
    input: '#ff8800\n#1c7ed6\n#336699\n\n#000',
    output: 'rgb(255, 136, 0)\nrgb(28, 126, 214)\nrgb(51, 102, 153)\n\nrgb(0, 0, 0)',
  },
  {
    input: 'FF880080\n#abcd\n#fff;',
    options: { syntax: 'spaces' },
    output: 'rgb(255 136 0 / 0.5)\nrgb(170 187 204 / 0.867)\nrgb(255 255 255)',
  },
  {
    input: '#808080\n#ff0080',
    output: 'rgb(128, 128, 128)\nrgb(255, 0, 128)',
  },
]

export const invalid = ['orange', '#ff880', '#ff8800\n#gg0000', 'rgb(255, 136, 0)']
