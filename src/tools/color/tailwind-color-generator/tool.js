// A Tailwind CSS color scale, 50 to 950, around one color.
import { readColor, writeHex, writeOklch } from '#lib/color/color.js'
import { cssRule } from '#lib/color/css.js'
import { tailwindScale } from '#lib/color/palette.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'Tailwind theme'

export const fields = [
  { id: 'color', type: 'color', label: 'Color', default: '#1c7ed6' },
  {
    id: 'name',
    type: 'text',
    label: 'Name of the color',
    description: 'Gives classes such as bg-brand-500.',
    default: 'brand',
  },
  {
    id: 'target',
    type: 'select',
    label: 'Write for',
    data: [
      { value: 'v4', label: 'Tailwind 4 (@theme, OKLCH)' },
      { value: 'v4hex', label: 'Tailwind 4 (@theme, HEX)' },
      { value: 'v3', label: 'Tailwind 3 (tailwind.config.js)' },
      { value: 'css', label: 'CSS variables' },
    ],
    default: 'v4',
  },
]

export function build({ color, name, target }) {
  const key = name.trim()
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(key)) {
    throw new ToolError(
      'The name must be in small letters, digits and hyphens, and start with a letter, such as brand or sky-blue.',
    )
  }
  const scale = tailwindScale(readColor(color))
  const pairs = (prefix, write) =>
    scale.map((item) => [`${prefix}${key}-${item.step}`, write(item)])
  const texts = {
    v4: () =>
      cssRule(
        '@theme',
        pairs('--color-', (item) => writeOklch(item)),
      ),
    v4hex: () =>
      cssRule(
        '@theme',
        pairs('--color-', (item) => writeHex(item)),
      ),
    css: () =>
      cssRule(
        ':root',
        pairs('--', (item) => writeHex(item)),
      ),
    v3: () =>
      `colors: {\n  ${/-/.test(key) ? `'${key}'` : key}: {\n${scale
        .map((item) => `    ${item.step}: '${writeHex(item)}',`)
        .join('\n')}\n  },\n},`,
  }
  return {
    colors: scale.map((item) => ({ color: writeHex(item), label: String(item.step) })),
    text: texts[target](),
  }
}

export const examples = [
  {
    values: { color: '#1c7ed6', name: 'brand' },
    output: {
      colors: [
        { color: '#f1f8ff', label: '50' },
        { color: '#ddecfc', label: '100' },
        { color: '#bed9f8', label: '200' },
        { color: '#92c0f3', label: '300' },
        { color: '#579ee7', label: '400' },
        { color: '#1c7ed6', label: '500' },
        { color: '#0068b9', label: '600' },
        { color: '#005599', label: '700' },
        { color: '#00437b', label: '800' },
        { color: '#003462', label: '900' },
        { color: '#03213f', label: '950' },
      ],
      text: '@theme {\n  --color-brand-50: oklch(97.49% 0.01232 249.92);\n  --color-brand-100: oklch(93.66% 0.02705 251.26);\n  --color-brand-200: oklch(87.63% 0.05093 251.26);\n  --color-brand-300: oklch(79.4% 0.08753 251.26);\n  --color-brand-400: oklch(68.43% 0.1305 251.26);\n  --color-brand-500: oklch(58.56% 0.15914 251.26);\n  --color-brand-600: oklch(51.3% 0.15041 251.29);\n  --color-brand-700: oklch(44.49% 0.13051 251.31);\n  --color-brand-800: oklch(38.13% 0.11196 251.34);\n  --color-brand-900: oklch(32.23% 0.09478 251.39);\n  --color-brand-950: oklch(24.5% 0.06684 251.26);\n}',
    },
  },
  {
    values: { color: '#ff8800', name: 'sky-blue', target: 'v3' },
    output: {
      colors: [
        { color: '#fff4ed', label: '50' },
        { color: '#ffe7d7', label: '100' },
        { color: '#ffd3b4', label: '200' },
        { color: '#ffb57f', label: '300' },
        { color: '#ff8800', label: '400' },
        { color: '#d47000', label: '500' },
        { color: '#af5b00', label: '600' },
        { color: '#8e4900', label: '700' },
        { color: '#703800', label: '800' },
        { color: '#562900', label: '900' },
        { color: '#351700', label: '950' },
      ],
      text: "colors: {\n  'sky-blue': {\n    50: '#fff4ed',\n    100: '#ffe7d7',\n    200: '#ffd3b4',\n    300: '#ffb57f',\n    400: '#ff8800',\n    500: '#d47000',\n    600: '#af5b00',\n    700: '#8e4900',\n    800: '#703800',\n    900: '#562900',\n    950: '#351700',\n  },\n},",
    },
  },
  {
    values: { color: 'hsl(150, 60%, 40%)', name: 'accent', target: 'css' },
    output: {
      colors: [
        { color: '#f1f9f4', label: '50' },
        { color: '#e0f1e5', label: '100' },
        { color: '#c4e4ce', label: '200' },
        { color: '#9bd3af', label: '300' },
        { color: '#63bb87', label: '400' },
        { color: '#29a366', label: '500' },
        { color: '#008850', label: '600' },
        { color: '#006e40', label: '700' },
        { color: '#005731', label: '800' },
        { color: '#004224', label: '900' },
        { color: '#002814', label: '950' },
      ],
      text: ':root {\n  --accent-50: #f1f9f4;\n  --accent-100: #e0f1e5;\n  --accent-200: #c4e4ce;\n  --accent-300: #9bd3af;\n  --accent-400: #63bb87;\n  --accent-500: #29a366;\n  --accent-600: #008850;\n  --accent-700: #006e40;\n  --accent-800: #005731;\n  --accent-900: #004224;\n  --accent-950: #002814;\n}',
    },
  },
  {
    values: { color: '#7048e8', name: ' violet ', target: 'v4hex' },
    output: {
      colors: [
        { color: '#f6f6ff', label: '50' },
        { color: '#eae9ff', label: '100' },
        { color: '#d6d4ff', label: '200' },
        { color: '#bdb7ff', label: '300' },
        { color: '#9e8fff', label: '400' },
        { color: '#8566ff', label: '500' },
        { color: '#7048e8', label: '600' },
        { color: '#5b34c5', label: '700' },
        { color: '#48289e', label: '800' },
        { color: '#362078', label: '900' },
        { color: '#20144a', label: '950' },
      ],
      text: '@theme {\n  --color-violet-50: #f6f6ff;\n  --color-violet-100: #eae9ff;\n  --color-violet-200: #d6d4ff;\n  --color-violet-300: #bdb7ff;\n  --color-violet-400: #9e8fff;\n  --color-violet-500: #8566ff;\n  --color-violet-600: #7048e8;\n  --color-violet-700: #5b34c5;\n  --color-violet-800: #48289e;\n  --color-violet-900: #362078;\n  --color-violet-950: #20144a;\n}',
    },
  },
  {
    values: { color: '#f08c00', name: 'gold', target: 'v3' },
    output: {
      colors: [
        { color: '#fff5ec', label: '50' },
        { color: '#fee8d5', label: '100' },
        { color: '#fbd3b0', label: '200' },
        { color: '#f9b576', label: '300' },
        { color: '#f08c00', label: '400' },
        { color: '#c87400', label: '500' },
        { color: '#a55f00', label: '600' },
        { color: '#864c00', label: '700' },
        { color: '#6a3b00', label: '800' },
        { color: '#512c00', label: '900' },
        { color: '#331900', label: '950' },
      ],
      text: "colors: {\n  gold: {\n    50: '#fff5ec',\n    100: '#fee8d5',\n    200: '#fbd3b0',\n    300: '#f9b576',\n    400: '#f08c00',\n    500: '#c87400',\n    600: '#a55f00',\n    700: '#864c00',\n    800: '#6a3b00',\n    900: '#512c00',\n    950: '#331900',\n  },\n},",
    },
  },
]

export const invalid = [
  { values: { color: 'blue' } },
  { values: { name: '' } },
  { values: { name: 'Brand' } },
  { values: { name: '2x' } },
  { values: { name: 'a--b' } },
]
