import { tailwindV4ToV3 } from '#lib/markup/tailwind-theme.js'

export const inputLabel = 'Tailwind 4 CSS'
export const outputLabel = 'tailwind.config.js'

export const run = (input) => tailwindV4ToV3(input)

export const examples = [
  {
    input:
      '@import "tailwindcss";\n\n@plugin "@tailwindcss/typography";\n\n@custom-variant dark (&:where(.dark, .dark *));\n\n@theme {\n  --color-brand: #1e40af;\n  --color-brand-light: #3b82f6;\n\n  --font-display: Oswald, sans-serif;\n\n  --text-huge: 4rem;\n  --text-huge--line-height: 1;\n\n  --spacing-18: 4.5rem;\n\n  --animate-wiggle: wiggle 1s ease-in-out infinite;\n\n  @keyframes wiggle {\n    0%, 100% {\n      transform: rotate(-3deg);\n    }\n    50% {\n      transform: rotate(3deg);\n    }\n  }\n}',
    output:
      "/** @type {import('tailwindcss').Config} */\nmodule.exports = {\n  content: [], // add the paths of your templates\n  darkMode: 'selector',\n  theme: {\n    extend: {\n      colors: {\n        brand: '#1e40af',\n        'brand-light': '#3b82f6',\n      },\n      fontFamily: {\n        display: ['Oswald', 'sans-serif'],\n      },\n      fontSize: {\n        huge: ['4rem', { lineHeight: '1' }],\n      },\n      spacing: {\n        18: '4.5rem',\n      },\n      animation: {\n        wiggle: 'wiggle 1s ease-in-out infinite',\n      },\n      keyframes: {\n        wiggle: {\n          '0%, 100%': {\n            transform: 'rotate(-3deg)',\n          },\n          '50%': {\n            transform: 'rotate(3deg)',\n          },\n        },\n      },\n    },\n  },\n  plugins: [require('@tailwindcss/typography')],\n}",
  },
  {
    input:
      '@import "tailwindcss" prefix(tw);\n@source "../templates/**/*.html";\n\n@theme {\n  --breakpoint-*: initial;\n  --breakpoint-sm: 40rem;\n  --breakpoint-lg: 64rem;\n  --radius: 0.5rem;\n  --inset-shadow-sm: inset 0 1px 1px #0001;\n}',
    output:
      "/** @type {import('tailwindcss').Config} */\nmodule.exports = {\n  content: ['../templates/**/*.html'],\n  prefix: 'tw-',\n  theme: {\n    screens: {\n      sm: '40rem',\n      lg: '64rem',\n    },\n    extend: {\n      borderRadius: {\n        DEFAULT: '0.5rem',\n      },\n    },\n  },\n}\n\n/*\n  Not converted:\n  - --inset-shadow-sm: Tailwind 3 has no theme key for this variable.\n*/",
  },
]

export const invalid = ['.card { color: red; }', '@theme { --color-brand: #1e40af;']
