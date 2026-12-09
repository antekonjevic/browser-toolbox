import { tailwindV3ToV4 } from '#lib/markup/tailwind-theme.js'

export const inputLabel = 'tailwind.config.js'
export const outputLabel = 'Tailwind 4 CSS'

export const run = (input) => tailwindV3ToV4(input)

export const examples = [
  {
    input:
      "/** @type {import('tailwindcss').Config} */\nmodule.exports = {\n  content: ['./src/**/*.{html,js}'],\n  darkMode: 'class',\n  theme: {\n    extend: {\n      colors: {\n        brand: { DEFAULT: '#1e40af', light: '#3b82f6' },\n      },\n      fontFamily: {\n        display: ['Oswald', 'sans-serif'],\n      },\n      fontSize: {\n        huge: ['4rem', { lineHeight: '1' }],\n      },\n      spacing: { 18: '4.5rem' },\n      animation: { wiggle: 'wiggle 1s ease-in-out infinite' },\n      keyframes: {\n        wiggle: {\n          '0%, 100%': { transform: 'rotate(-3deg)' },\n          '50%': { transform: 'rotate(3deg)' },\n        },\n      },\n    },\n  },\n  plugins: [require('@tailwindcss/typography')],\n}",
    output:
      '@import "tailwindcss";\n\n@plugin "@tailwindcss/typography";\n\n@custom-variant dark (&:is(.dark *));\n\n@theme {\n  --color-brand: #1e40af;\n  --color-brand-light: #3b82f6;\n\n  --font-display: Oswald, sans-serif;\n\n  --text-huge: 4rem;\n  --text-huge--line-height: 1;\n\n  --spacing-18: 4.5rem;\n\n  --animate-wiggle: wiggle 1s ease-in-out infinite;\n\n  @keyframes wiggle {\n    0%, 100% {\n      transform: rotate(-3deg);\n    }\n    50% {\n      transform: rotate(3deg);\n    }\n  }\n}\n\n/*\n  Not converted:\n  - content: Tailwind 4 finds your files itself. Add @source for any it misses.\n*/',
  },
  {
    input:
      "export default {\n  prefix: 'tw-',\n  theme: {\n    screens: { sm: '640px', lg: '1024px' },\n    extend: {\n      colors: { primary: colors.indigo },\n      zIndex: { 60: '60' },\n    },\n  },\n}",
    output:
      '@import "tailwindcss" prefix(tw);\n\n@theme {\n  --breakpoint-*: initial;\n  --breakpoint-sm: 640px;\n  --breakpoint-lg: 1024px;\n}\n\n/*\n  Not converted:\n  - theme.extend.colors.primary: not a plain value (colors.indigo).\n  - theme.extend.zIndex: Tailwind 4 has no theme variable for this key.\n*/',
  },
]

export const invalid = ['@theme { --color-brand: #1e40af; }', 'module.exports = { theme: {']
