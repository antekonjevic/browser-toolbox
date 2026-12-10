import { colorConverter } from '#lib/color/converter.js'

export const { inputLabel, outputLabel, options, run, swatches } = colorConverter('hex', 'hsl')

export const examples = [
  {
    input: '#ff8800\n#1c7ed6\n#336699\n\n#000',
    output: 'hsl(32, 100%, 50%)\nhsl(208.4, 76.9%, 47.5%)\nhsl(210, 50%, 40%)\n\nhsl(0, 0%, 0%)',
  },
  {
    input: 'FF880080\n#abcd\n#fff;',
    options: { syntax: 'spaces' },
    output: 'hsl(32 100% 50% / 0.5)\nhsl(210 25% 73.3% / 0.867)\nhsl(0 0% 100%)',
  },
  {
    input: '#808080\n#ff0080',
    output: 'hsl(0, 0%, 50.2%)\nhsl(329.9, 100%, 50%)',
  },
]

export const invalid = ['orange', '#ff880', '#ff8800\n#gg0000', 'rgb(255, 136, 0)']
