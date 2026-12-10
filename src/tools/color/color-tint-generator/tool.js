import { mixer } from '#lib/color/mixer.js'

export const { outputLabel, fields, build } = mixer('tint')

export const examples = [
  {
    values: { color: '#1c7ed6', steps: 10 },
    output: {
      colors: [
        { color: '#1c7ed6', label: '0%' },
        { color: '#338bda', label: '10%' },
        { color: '#4998de', label: '20%' },
        { color: '#60a5e2', label: '30%' },
        { color: '#77b2e6', label: '40%' },
        { color: '#8ebfeb', label: '50%' },
        { color: '#a4cbef', label: '60%' },
        { color: '#bbd8f3', label: '70%' },
        { color: '#d2e5f7', label: '80%' },
        { color: '#e8f2fb', label: '90%' },
      ],
      text: '#1c7ed6\n#338bda\n#4998de\n#60a5e2\n#77b2e6\n#8ebfeb\n#a4cbef\n#bbd8f3\n#d2e5f7\n#e8f2fb',
    },
  },
  {
    values: { color: '#ff8800', steps: 4, format: 'rgb', variables: true },
    output: {
      colors: [
        { color: '#ff8800', label: '0%' },
        { color: '#ffa640', label: '25%' },
        { color: '#ffc380', label: '50%' },
        { color: '#ffe1bf', label: '75%' },
      ],
      text: ':root {\n  --tint-0: rgb(255, 136, 0);\n  --tint-25: rgb(255, 166, 64);\n  --tint-50: rgb(255, 195, 128);\n  --tint-75: rgb(255, 225, 191);\n}',
    },
  },
  {
    values: { color: 'hsl(150, 60%, 40%)', steps: 3, format: 'oklch' },
    output: {
      colors: [
        { color: '#29a366', label: '0%' },
        { color: '#70c299', label: '33%' },
        { color: '#b8e0cc', label: '67%' },
      ],
      text: 'oklch(63.56% 0.13984 156.15)\noklch(74.98% 0.10055 160.87)\noklch(87.31% 0.05106 163.51)',
    },
  },
]

export const invalid = [{ values: { color: 'blue' } }, { values: { color: '#12' } }]
