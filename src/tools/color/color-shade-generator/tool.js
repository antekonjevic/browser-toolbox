import { mixer } from '#lib/color/mixer.js'

export const { outputLabel, fields, build } = mixer('shade')

export const examples = [
  {
    values: { color: '#1c7ed6', steps: 10 },
    output: {
      colors: [
        { color: '#1c7ed6', label: '0%' },
        { color: '#1971c1', label: '10%' },
        { color: '#1665ab', label: '20%' },
        { color: '#145896', label: '30%' },
        { color: '#114c80', label: '40%' },
        { color: '#0e3f6b', label: '50%' },
        { color: '#0b3256', label: '60%' },
        { color: '#082640', label: '70%' },
        { color: '#06192b', label: '80%' },
        { color: '#030d15', label: '90%' },
      ],
      text: '#1c7ed6\n#1971c1\n#1665ab\n#145896\n#114c80\n#0e3f6b\n#0b3256\n#082640\n#06192b\n#030d15',
    },
  },
  {
    values: { color: '#ff8800', steps: 4, format: 'rgb', variables: true },
    output: {
      colors: [
        { color: '#ff8800', label: '0%' },
        { color: '#bf6600', label: '25%' },
        { color: '#804400', label: '50%' },
        { color: '#402200', label: '75%' },
      ],
      text: ':root {\n  --shade-0: rgb(255, 136, 0);\n  --shade-25: rgb(191, 102, 0);\n  --shade-50: rgb(128, 68, 0);\n  --shade-75: rgb(64, 34, 0);\n}',
    },
  },
  {
    values: { color: 'hsl(150, 60%, 40%)', steps: 3, format: 'oklch' },
    output: {
      colors: [
        { color: '#29a366', label: '0%' },
        { color: '#1b6d44', label: '33%' },
        { color: '#0e3622', label: '67%' },
      ],
      text: 'oklch(63.56% 0.13984 156.15)\noklch(47.51% 0.10151 156.62)\noklch(29.96% 0.05871 157.8)',
    },
  },
]

export const invalid = [{ values: { color: 'blue' } }, { values: { color: '#12' } }]
