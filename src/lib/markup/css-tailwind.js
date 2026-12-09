// CSS declarations as Tailwind CSS v4 utility classes. A declaration with no
// utility of its own becomes an arbitrary property such as [mask-type:alpha],
// so nothing is dropped. Lengths in px and rem use the spacing scale, with
// 1rem taken as 16px, Tailwind's default.
import { cssTree } from './css.js'
import { joinSteps, selectorSteps } from './css-scss.js'

// ---- Values ------------------------------------------------------------------

/** A value inside […]: spaces become underscores, which Tailwind turns back. */
export function arbitrary(value) {
  const text = /["']/.test(value) ? value : value.replace(/,\s+/g, ',')
  return text.replace(/url\([^)]*\)|_|\s+/g, (match) =>
    match === '_' ? '\\_' : match.startsWith('url(') ? match : '_',
  )
}

const number = (text) => (/^-?(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : null)

/** { n, unit } for a plain length or number, else null. */
function measure(value) {
  const match = /^(-?(?:\d+\.?\d*|\.\d+))([a-z%]*)$/i.exec(value)
  return match ? { n: Number(match[1]), unit: match[2].toLowerCase() } : null
}

const trimNumber = (n) => String(Number(n.toFixed(4)))

/**
 * The spacing-scale name of a length: 16px and 1rem are "4", 1px is "px".
 * Tailwind takes any multiple of 0.25. Returns { key, negative } or null.
 */
function spacing(value) {
  const length = measure(value)
  if (!length) return null
  const { n, unit } = length
  if (n === 0) return { key: '0', negative: false }
  if (unit === 'px' && Math.abs(n) === 1) return { key: 'px', negative: n < 0 }
  const steps = unit === 'px' ? n / 4 : unit === 'rem' ? n * 4 : null
  if (steps === null || !Number.isInteger(Math.round(steps * 1e6) / 1e6 / 0.25)) return null
  return { key: trimNumber(Math.abs(steps)), negative: steps < 0 }
}

const FRACTIONS = [
  [50, '1/2'],
  [100 / 3, '1/3'],
  [200 / 3, '2/3'],
  [25, '1/4'],
  [75, '3/4'],
  [20, '1/5'],
  [40, '2/5'],
  [60, '3/5'],
  [80, '4/5'],
  [100 / 6, '1/6'],
  [500 / 6, '5/6'],
]

/** A percentage as "full" or a fraction such as "1/2", else null. */
function fraction(value) {
  const length = measure(value)
  if (length?.unit !== '%') return null
  const n = Math.abs(length.n)
  const key = n === 100 ? 'full' : FRACTIONS.find(([percent]) => Math.abs(percent - n) < 0.01)?.[1]
  return key ? { key, negative: length.n < 0 } : null
}

const signed = (prefix, { key, negative }) => `${negative ? '-' : ''}${prefix}-${key}`

/**
 * prefix-4, prefix-1/2, prefix-auto or prefix-[value]. Only some properties
 * have classes for negative values (-mt-4); the others get prefix-[-4px].
 */
function sized(prefix, value, keywords = {}, negative = false) {
  if (value in keywords) return `${prefix}-${keywords[value]}`
  const scale = spacing(value) ?? fraction(value)
  return scale && (negative || !scale.negative)
    ? signed(prefix, scale)
    : `${prefix}-[${arbitrary(value)}]`
}

const SIZE_WORDS = {
  auto: 'auto',
  'min-content': 'min',
  'max-content': 'max',
  'fit-content': 'fit',
}

const COLOR_WORDS = {
  transparent: 'transparent',
  currentcolor: 'current',
  inherit: 'inherit',
  black: 'black',
  '#000': 'black',
  '#000000': 'black',
  white: 'white',
  '#fff': 'white',
  '#ffffff': 'white',
}

const isColor = (value) =>
  value.toLowerCase() in COLOR_WORDS ||
  /^#[0-9a-f]{3,8}$/i.test(value) ||
  /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\([^()]*(\([^()]*\)[^()]*)*\)$/i.test(
    value,
  )

/** prefix-white, prefix-[#1d4ed8], or prefix-[color:var(--x)] where the type is not plain. */
function colored(prefix, value) {
  const word = COLOR_WORDS[value.toLowerCase()]
  if (word) return `${prefix}-${word}`
  return `${prefix}-[${value.includes('var(') ? 'color:' : ''}${arbitrary(value)}]`
}

/** Splits a value at its top-level spaces: "1px solid rgb(0 0 0)" has three parts. */
export function parts(value) {
  const out = []
  let depth = 0
  let current = ''
  for (const char of value) {
    if (char === '(') depth++
    if (char === ')') depth--
    if (char === ' ' && depth === 0) {
      if (current) out.push(current)
      current = ''
    } else current += char
  }
  if (current) out.push(current)
  return out
}

// ---- Properties --------------------------------------------------------------

const words = (map) => (value) => (value in map ? [map[value]] : null)
const same = (prefix, list) =>
  words(
    Object.fromEntries(list.split(' ').map((word) => [word, prefix ? `${prefix}-${word}` : word])),
  )
const size = (prefix, keywords) => (value) => [sized(prefix, value, { ...SIZE_WORDS, ...keywords })]
const space = (prefix, keywords, negative) => (value) => [sized(prefix, value, keywords, negative)]
const color = (prefix) => (value) => [colored(prefix, value)]

/** Integers such as z-index and order: z-10, -z-10, z-[calc(…)]. */
const integer =
  (prefix, keywords = {}) =>
  (value) => {
    if (value in keywords) return [`${prefix}-${keywords[value]}`]
    const n = number(value)
    if (n === null || !Number.isInteger(n)) return [`${prefix}-[${arbitrary(value)}]`]
    return [`${n < 0 ? '-' : ''}${prefix}-${Math.abs(n)}`]
  }

/** padding, margin, inset and gap shorthands, by their one to four values. */
const box = (names, keywords, negative) => (value) => {
  const values = parts(value)
  const [all, y, x, top, right, bottom, left] = names
  const one = (prefix, v) => sized(prefix, v, keywords, negative)
  if (values.length === 1) return [one(all, values[0])]
  if (values.length === 2) return [one(y, values[0]), one(x, values[1])]
  if (values.length === 3) return [one(top, values[0]), one(x, values[1]), one(bottom, values[2])]
  if (values.length !== 4) return null
  if (values[0] === values[2] && values[1] === values[3]) {
    return [one(y, values[0]), one(x, values[1])]
  }
  return [one(top, values[0]), one(right, values[1]), one(bottom, values[2]), one(left, values[3])]
}

const AUTO = { auto: 'auto' }
const padding = ['p', 'py', 'px', 'pt', 'pr', 'pb', 'pl']
const margin = ['m', 'my', 'mx', 'mt', 'mr', 'mb', 'ml']
const inset = ['inset', 'inset-y', 'inset-x', 'top', 'right', 'bottom', 'left']

const FONT_SIZES = {
  12: 'xs',
  14: 'sm',
  16: 'base',
  18: 'lg',
  20: 'xl',
  24: '2xl',
  30: '3xl',
  36: '4xl',
  48: '5xl',
  60: '6xl',
  72: '7xl',
  96: '8xl',
  128: '9xl',
}
const RADII = {
  0: 'none',
  2: 'xs',
  4: 'sm',
  6: 'md',
  8: 'lg',
  12: 'xl',
  16: '2xl',
  24: '3xl',
  32: '4xl',
  9999: 'full',
}
const WEIGHTS = {
  100: 'thin',
  200: 'extralight',
  300: 'light',
  400: 'normal',
  normal: 'normal',
  500: 'medium',
  600: 'semibold',
  700: 'bold',
  bold: 'bold',
  800: 'extrabold',
  900: 'black',
}
const LEADING = {
  1: 'none',
  1.25: 'tight',
  1.375: 'snug',
  1.5: 'normal',
  1.625: 'relaxed',
  2: 'loose',
}
const TRACKING = {
  '-0.05em': 'tighter',
  '-0.025em': 'tight',
  '0em': 'normal',
  '0.025em': 'wide',
  '0.05em': 'wider',
  '0.1em': 'widest',
}

/** A length in px, reading rem at 16px; null for other units. */
function pixels(value) {
  const length = measure(value)
  if (!length) return null
  if (length.unit === 'px' || length.n === 0) return length.n
  return length.unit === 'rem' ? length.n * 16 : null
}

const named =
  (prefix, table, hint = '') =>
  (value) => {
    const px = pixels(value)
    const name = px === null ? undefined : table[Number(px.toFixed(4))]
    if (name) return [`${prefix}-${name}`]
    // Tailwind cannot tell what a variable or a bare number is; the hint says it.
    const unclear = value.includes('var(') || number(value) !== null
    return [`${prefix}-[${unclear ? hint : ''}${arbitrary(value)}]`]
  }

const radius = (prefix) => (value) =>
  parts(value).length > 1 || value.includes('/')
    ? [`${prefix}-[${arbitrary(value)}]`]
    : named(prefix, RADII)(value)

/** Whole pixels as prefix-2; 1px as the bare prefix when `bare` is set. */
const pixelCount =
  (prefix, { bare = false, hint = '' } = {}) =>
  (value) => {
    const px = pixels(value)
    if (px === 1 && bare) return [prefix]
    if (px !== null && Number.isInteger(px) && px >= 0) return [`${prefix}-${px}`]
    return [`${prefix}-[${value.includes('var(') ? hint : ''}${arbitrary(value)}]`]
  }

const BORDER_STYLES = new Set(['solid', 'dashed', 'dotted', 'double', 'hidden', 'none'])

/** border and border-{side} shorthands: a width, a style and a color in any order. */
const border = (prefix) => (value) => {
  if (value === 'none') return prefix === 'border' ? ['border-none'] : null
  const out = []
  let width = false
  for (const part of parts(value)) {
    if (BORDER_STYLES.has(part)) {
      // Tailwind's base styles already make every border solid. Its other
      // style classes set all four sides, so they cannot stand for one side.
      if (part !== 'solid' && prefix !== 'border') return null
      if (part !== 'solid') out.push(`border-${part}`)
    } else if (pixels(part) !== null) {
      width = true
      out.push(...pixelCount(prefix, { bare: true })(part))
    } else if (/^(thin|medium|thick)$/.test(part)) return null
    else out.push(colored(prefix, part))
  }
  // Without a width the border is "medium" wide, which has no class.
  return width ? out : null
}

const milliseconds = (prefix) => (value) => {
  const time = measure(value)
  const ms = time?.unit === 'ms' ? time.n : time?.unit === 's' ? time.n * 1000 : null
  return ms !== null && Number.isInteger(ms) && ms >= 0
    ? [`${prefix}-${ms}`]
    : [`${prefix}-[${arbitrary(value)}]`]
}

const repeat = (prefix) => (value) => {
  const match = /^repeat\((\d+),\s*minmax\(0(?:px)?,\s*1fr\)\)$/.exec(value)
  if (match) return [`${prefix}-${match[1]}`]
  if (value === 'none' || value === 'subgrid') return [`${prefix}-${value}`]
  return [`${prefix}-[${arbitrary(value)}]`]
}

const span = (prefix) => (value) => {
  const match = /^span (\d+) \/ span \1$/.exec(value)
  if (match) return [`${prefix}-span-${match[1]}`]
  if (value === '1 / -1') return [`${prefix}-span-full`]
  if (value === 'auto') return [`${prefix}-auto`]
  return [`${prefix}-[${arbitrary(value)}]`]
}

const CURSORS =
  'auto default pointer wait text move help not-allowed none context-menu progress cell crosshair ' +
  'vertical-text alias copy no-drop grab grabbing all-scroll col-resize row-resize n-resize e-resize ' +
  's-resize w-resize ne-resize nw-resize se-resize sw-resize ew-resize ns-resize nesw-resize ' +
  'nwse-resize zoom-in zoom-out'

const ALIGN = { 'flex-start': 'start', 'flex-end': 'end', center: 'center', stretch: 'stretch' }
const DISTRIBUTE = {
  'space-between': 'between',
  'space-around': 'around',
  'space-evenly': 'evenly',
}
const prefixAll = (prefix, map) =>
  words(Object.fromEntries(Object.entries(map).map(([key, name]) => [key, `${prefix}-${name}`])))

const PROPERTIES = {
  // Layout
  display: words({
    block: 'block',
    'inline-block': 'inline-block',
    inline: 'inline',
    flex: 'flex',
    'inline-flex': 'inline-flex',
    grid: 'grid',
    'inline-grid': 'inline-grid',
    contents: 'contents',
    table: 'table',
    'table-row': 'table-row',
    'table-cell': 'table-cell',
    'flow-root': 'flow-root',
    'list-item': 'list-item',
    none: 'hidden',
  }),
  position: same('', 'static fixed absolute relative sticky'),
  visibility: words({ visible: 'visible', hidden: 'invisible', collapse: 'collapse' }),
  'box-sizing': words({ 'border-box': 'box-border', 'content-box': 'box-content' }),
  float: same('float', 'left right none'),
  clear: same('clear', 'left right both none'),
  isolation: words({ isolate: 'isolate', auto: 'isolation-auto' }),
  'object-fit': same('object', 'contain cover fill none scale-down'),
  'object-position': same('object', 'center top bottom left right'),
  overflow: same('overflow', 'auto hidden clip visible scroll'),
  'overflow-x': same('overflow-x', 'auto hidden clip visible scroll'),
  'overflow-y': same('overflow-y', 'auto hidden clip visible scroll'),
  'overscroll-behavior': same('overscroll', 'auto contain none'),
  inset: box(inset, AUTO, true),
  top: space('top', AUTO, true),
  right: space('right', AUTO, true),
  bottom: space('bottom', AUTO, true),
  left: space('left', AUTO, true),
  'z-index': integer('z', AUTO),

  // Flexbox and grid
  'flex-direction': words({
    row: 'flex-row',
    'row-reverse': 'flex-row-reverse',
    column: 'flex-col',
    'column-reverse': 'flex-col-reverse',
  }),
  'flex-wrap': same('flex', 'wrap nowrap wrap-reverse'),
  flex: (value) => {
    const known = {
      '1 1 0%': 'flex-1',
      '1 1 auto': 'flex-auto',
      auto: 'flex-auto',
      none: 'flex-none',
    }
    if (value in known) return [known[value]]
    if (value === '0 1 auto' || value === 'initial') return ['flex-initial']
    const n = number(value)
    return [
      n !== null && Number.isInteger(n) && n >= 0 ? `flex-${n}` : `flex-[${arbitrary(value)}]`,
    ]
  },
  'flex-grow': (value) => (value === '1' ? ['grow'] : integer('grow')(value)),
  'flex-shrink': (value) => (value === '1' ? ['shrink'] : integer('shrink')(value)),
  'flex-basis': size('basis'),
  order: integer('order'),
  'justify-content': prefixAll('justify', { ...ALIGN, ...DISTRIBUTE, normal: 'normal' }),
  'align-items': prefixAll('items', { ...ALIGN, baseline: 'baseline' }),
  'align-self': prefixAll('self', { ...ALIGN, auto: 'auto', baseline: 'baseline' }),
  'align-content': prefixAll('content', {
    ...ALIGN,
    ...DISTRIBUTE,
    normal: 'normal',
    baseline: 'baseline',
  }),
  'justify-items': same('justify-items', 'start end center stretch normal'),
  'justify-self': prefixAll('justify-self', { ...ALIGN, auto: 'auto' }),
  'place-content': prefixAll('place-content', {
    center: 'center',
    start: 'start',
    end: 'end',
    stretch: 'stretch',
    baseline: 'baseline',
    ...DISTRIBUTE,
  }),
  'place-items': same('place-items', 'start end center baseline stretch'),
  'place-self': same('place-self', 'auto start end center stretch'),
  gap: (value) => {
    const values = parts(value)
    if (values.length === 1) return [sized('gap', values[0])]
    return values.length === 2 ? [sized('gap-y', values[0]), sized('gap-x', values[1])] : null
  },
  'row-gap': space('gap-y'),
  'column-gap': space('gap-x'),
  'grid-template-columns': repeat('grid-cols'),
  'grid-template-rows': repeat('grid-rows'),
  'grid-column': span('col'),
  'grid-row': span('row'),
  'grid-column-start': integer('col-start', AUTO),
  'grid-column-end': integer('col-end', AUTO),
  'grid-row-start': integer('row-start', AUTO),
  'grid-row-end': integer('row-end', AUTO),
  'grid-auto-flow': words({
    row: 'grid-flow-row',
    column: 'grid-flow-col',
    dense: 'grid-flow-dense',
    'row dense': 'grid-flow-row-dense',
    'column dense': 'grid-flow-col-dense',
  }),

  // Spacing and sizing
  padding: box(padding),
  'padding-top': space('pt'),
  'padding-right': space('pr'),
  'padding-bottom': space('pb'),
  'padding-left': space('pl'),
  'padding-inline': space('px'),
  'padding-block': space('py'),
  margin: box(margin, AUTO, true),
  'margin-top': space('mt', AUTO, true),
  'margin-right': space('mr', AUTO, true),
  'margin-bottom': space('mb', AUTO, true),
  'margin-left': space('ml', AUTO, true),
  'margin-inline': space('mx', AUTO, true),
  'margin-block': space('my', AUTO, true),
  width: size('w', { '100vw': 'screen' }),
  height: size('h', { '100vh': 'screen' }),
  'min-width': size('min-w'),
  'max-width': size('max-w', { none: 'none' }),
  'min-height': size('min-h', { '100vh': 'screen' }),
  'max-height': size('max-h', { none: 'none', '100vh': 'screen' }),

  // Typography
  'font-size': named('text', FONT_SIZES, 'length:'),
  'font-weight': (value) => [
    value in WEIGHTS
      ? `font-${WEIGHTS[value]}`
      : `font-[${value.includes('var(') ? 'weight:' : ''}${arbitrary(value)}]`,
  ],
  'font-style': words({ italic: 'italic', normal: 'not-italic' }),
  'font-family': (value) => [`font-[family-name:${arbitrary(value)}]`],
  'line-height': (value) => {
    const n = number(value)
    if (n !== null) return [n in LEADING ? `leading-${LEADING[n]}` : `leading-[${value}]`]
    return [sized('leading', value)]
  },
  'letter-spacing': (value) => {
    const key = value === '0' || value === 'normal' ? '0em' : value.replace(/^(-?)\./, '$10.')
    return [key in TRACKING ? `tracking-${TRACKING[key]}` : `tracking-[${arbitrary(value)}]`]
  },
  'text-align': same('text', 'left center right justify start end'),
  color: color('text'),
  'text-transform': words({
    uppercase: 'uppercase',
    lowercase: 'lowercase',
    capitalize: 'capitalize',
    none: 'normal-case',
  }),
  'text-decoration-line': words({
    underline: 'underline',
    overline: 'overline',
    'line-through': 'line-through',
    none: 'no-underline',
  }),
  'text-overflow': words({ ellipsis: 'text-ellipsis', clip: 'text-clip' }),
  'text-indent': space('indent', {}, true),
  'white-space': same('whitespace', 'normal nowrap pre pre-line pre-wrap break-spaces'),
  'word-break': words({ 'break-all': 'break-all', 'keep-all': 'break-keep' }),
  'overflow-wrap': words({ 'break-word': 'break-words' }),
  'vertical-align': same('align', 'baseline top middle bottom text-top text-bottom sub super'),
  'list-style-type': same('list', 'none disc decimal'),
  'list-style-position': same('list', 'inside outside'),
  content: (value) => [`content-[${arbitrary(value)}]`],

  // Backgrounds
  'background-color': color('bg'),
  background: (value) => {
    if (value === 'none') return ['bg-none']
    return isColor(value) || /^var\([^()]*\)$/.test(value) ? [colored('bg', value)] : null
  },
  'background-image': (value) =>
    value === 'none'
      ? ['bg-none']
      : [`bg-[${value.includes('var(') ? 'image:' : ''}${arbitrary(value)}]`],
  'background-size': same('bg', 'cover contain auto'),
  'background-repeat': words({
    repeat: 'bg-repeat',
    'no-repeat': 'bg-no-repeat',
    'repeat-x': 'bg-repeat-x',
    'repeat-y': 'bg-repeat-y',
    round: 'bg-repeat-round',
    space: 'bg-repeat-space',
  }),
  'background-position': same('bg', 'center top bottom left right'),
  'background-attachment': same('bg', 'fixed local scroll'),
  'background-clip': words({
    'border-box': 'bg-clip-border',
    'padding-box': 'bg-clip-padding',
    'content-box': 'bg-clip-content',
    text: 'bg-clip-text',
  }),

  // Borders
  border: border('border'),
  'border-top': border('border-t'),
  'border-right': border('border-r'),
  'border-bottom': border('border-b'),
  'border-left': border('border-l'),
  'border-width': pixelCount('border', { bare: true, hint: 'length:' }),
  'border-top-width': pixelCount('border-t', { bare: true, hint: 'length:' }),
  'border-right-width': pixelCount('border-r', { bare: true, hint: 'length:' }),
  'border-bottom-width': pixelCount('border-b', { bare: true, hint: 'length:' }),
  'border-left-width': pixelCount('border-l', { bare: true, hint: 'length:' }),
  'border-style': same('border', 'solid dashed dotted double hidden none'),
  'border-color': (value) => (parts(value).length === 1 ? [colored('border', value)] : null),
  'border-top-color': color('border-t'),
  'border-right-color': color('border-r'),
  'border-bottom-color': color('border-b'),
  'border-left-color': color('border-l'),
  'border-collapse': words({ collapse: 'border-collapse', separate: 'border-separate' }),
  'border-radius': radius('rounded'),
  'border-top-left-radius': radius('rounded-tl'),
  'border-top-right-radius': radius('rounded-tr'),
  'border-bottom-right-radius': radius('rounded-br'),
  'border-bottom-left-radius': radius('rounded-bl'),
  outline: words({ none: 'outline-none' }),
  'outline-style': same('outline', 'solid dashed dotted double none'),
  'outline-width': pixelCount('outline', { hint: 'length:' }),
  'outline-offset': pixelCount('outline-offset'),
  'outline-color': color('outline'),
  'box-shadow': (value) => [value === 'none' ? 'shadow-none' : `shadow-[${arbitrary(value)}]`],
  opacity: (value) => {
    const length = measure(value)
    const percent = length?.unit === '%' ? length.n : length?.unit === '' ? length.n * 100 : null
    const whole = percent === null ? null : Number(percent.toFixed(4))
    return [
      Number.isInteger(whole) && whole >= 0 ? `opacity-${whole}` : `opacity-[${arbitrary(value)}]`,
    ]
  },

  // Everything else
  cursor: (value) => same('cursor', CURSORS)(value) ?? [`cursor-[${arbitrary(value)}]`],
  'pointer-events': same('pointer-events', 'none auto'),
  'user-select': same('select', 'none text all auto'),
  resize: words({
    none: 'resize-none',
    both: 'resize',
    vertical: 'resize-y',
    horizontal: 'resize-x',
  }),
  appearance: same('appearance', 'none auto'),
  'table-layout': same('table', 'auto fixed'),
  'scroll-behavior': same('scroll', 'auto smooth'),
  'transition-property': words({ none: 'transition-none' }),
  'transition-duration': milliseconds('duration'),
  'transition-delay': milliseconds('delay'),
  'transition-timing-function': words({ linear: 'ease-linear' }),
  transform: words({ none: 'transform-none' }),
  'aspect-ratio': (value) => {
    const known = {
      auto: 'aspect-auto',
      '1 / 1': 'aspect-square',
      1: 'aspect-square',
      '16 / 9': 'aspect-video',
    }
    if (value in known) return [known[value]]
    const ratio = /^(\d+) \/ (\d+)$/.exec(value)
    return [ratio ? `aspect-${ratio[1]}/${ratio[2]}` : `aspect-[${arbitrary(value)}]`]
  },
  fill: (value) => [value === 'none' ? 'fill-none' : colored('fill', value)],
  stroke: (value) => [value === 'none' ? 'stroke-none' : colored('stroke', value)],
  'stroke-width': (value) => [
    /^\d+$/.test(value)
      ? `stroke-${value}`
      : `stroke-[${value.includes('var(') ? 'length:' : ''}${arbitrary(value)}]`,
  ],
  'accent-color': color('accent'),
  'caret-color': color('caret'),
}

/** The classes for one declaration. `value` may end with !important. */
export function utilitiesFor(property, value) {
  const important = /\s*!important$/i.test(value)
  const plain = value.replace(/\s*!important$/i, '')
  const handler = Object.hasOwn(PROPERTIES, property) ? PROPERTIES[property] : () => null
  // Keywords are matched in lower case. Where the value itself ends up in the
  // class, it is written as given: font and grid line names keep their case.
  let utilities = handler(plain.toLowerCase())
  if (utilities?.some((utility) => utility.includes('['))) utilities = handler(plain)
  utilities ??= [`[${property}:${arbitrary(plain)}]`]
  return utilities.map((utility) => (important ? `${utility}!` : utility))
}

// ---- Selectors and at-rules ----------------------------------------------------

const PSEUDO_VARIANTS = {
  ':hover': 'hover',
  ':focus': 'focus',
  ':focus-visible': 'focus-visible',
  ':focus-within': 'focus-within',
  ':active': 'active',
  ':visited': 'visited',
  ':target': 'target',
  ':disabled': 'disabled',
  ':enabled': 'enabled',
  ':checked': 'checked',
  ':indeterminate': 'indeterminate',
  ':default': 'default',
  ':required': 'required',
  ':optional': 'optional',
  ':valid': 'valid',
  ':invalid': 'invalid',
  ':read-only': 'read-only',
  ':empty': 'empty',
  ':placeholder-shown': 'placeholder-shown',
  ':first-child': 'first',
  ':last-child': 'last',
  ':only-child': 'only',
  ':nth-child(odd)': 'odd',
  ':nth-child(even)': 'even',
  ':first-of-type': 'first-of-type',
  ':last-of-type': 'last-of-type',
  '::before': 'before',
  ':before': 'before',
  '::after': 'after',
  ':after': 'after',
  '::placeholder': 'placeholder',
  '::selection': 'selection',
  '::marker': 'marker',
  '::first-line': 'first-line',
  '::first-letter': 'first-letter',
  '::file-selector-button': 'file',
  '::backdrop': 'backdrop',
}

/**
 * A selector as the element it names and the variants its state adds:
 * ".btn:hover::before" is ".btn" with ["hover", "before"].
 */
export function selectorVariants(selector) {
  const steps = selectorSteps(selector)
  if (!steps) return { base: selector, variants: [] }
  let end = steps.length
  while (end > 1 && steps[end - 1].startsWith('&:')) end--
  const variants = steps.slice(end).map((step) => {
    const pseudo = step.slice(1).toLowerCase()
    return PSEUDO_VARIANTS[pseudo] ?? `[&${arbitrary(step.slice(1))}]`
  })
  return { base: steps.slice(0, end).reduce(joinSteps), variants }
}

const BREAKPOINTS = { 640: 'sm', 768: 'md', 1024: 'lg', 1280: 'xl', 1536: '2xl' }

const MEDIA = {
  '(prefers-color-scheme: dark)': 'dark',
  '(prefers-reduced-motion: reduce)': 'motion-reduce',
  '(prefers-reduced-motion: no-preference)': 'motion-safe',
  '(prefers-contrast: more)': 'contrast-more',
  '(prefers-contrast: less)': 'contrast-less',
  '(orientation: portrait)': 'portrait',
  '(orientation: landscape)': 'landscape',
  '(forced-colors: active)': 'forced-colors',
  print: 'print',
}

/** The variant for an at-rule's head, or null when it has none (@keyframes, @font-face). */
export function atRuleVariant(head) {
  const media = /^@media\s+(.+)$/i.exec(head)
  if (media) {
    const query = media[1].toLowerCase()
    if (query in MEDIA) return MEDIA[query]
    const min = /^(?:screen and )?\(min-width: ([^()]+)\)$/.exec(query)
    if (min) {
      const px = pixels(min[1])
      return BREAKPOINTS[px] ?? `min-[${min[1]}]`
    }
    return `[@media${arbitrary(media[1].replace(/:\s+/g, ':'))}]`
  }
  const supports = /^@supports\s+\(([^()]+)\)$/i.exec(head)
  if (supports) return `supports-[${arbitrary(supports[1].replace(/:\s+/g, ':'))}]`
  if (/^@(supports|container)\b/i.test(head)) {
    return `[${arbitrary(head.replace(/:\s+/g, ':').replace(/^(@[\w-]+)\s+\(/, '$1('))}]`
  }
  return null
}

// ---- The style sheet -----------------------------------------------------------

/** Pairs that Tailwind has one class for. */
function combine(classes) {
  let out = classes
  const has = (name) => out.includes(name)
  if (has('overflow-hidden') && has('text-ellipsis') && has('whitespace-nowrap')) {
    out = out.filter(
      (name) => !['overflow-hidden', 'text-ellipsis', 'whitespace-nowrap'].includes(name),
    )
    out.push('truncate')
  }
  for (const name of out) {
    const match = /^w-(.+)$/.exec(name)
    if (match && match[1] !== 'screen' && has(`h-${match[1]}`)) {
      out = out
        .map((n) => (n === name ? `size-${match[1]}` : n))
        .filter((n) => n !== `h-${match[1]}`)
    }
  }
  return out
}

export function cssToTailwind(text) {
  // label → classes, in the order the selectors first appear.
  const groups = new Map()
  const skipped = []
  const add = (label, variants, declarations) => {
    const prefix = variants.map((variant) => `${variant}:`).join('')
    const classes = combine(
      declarations.flatMap((item) => utilitiesFor(item.property, item.value)),
    ).map((name) => prefix + name)
    const list = groups.get(label) ?? []
    for (const name of classes) if (!list.includes(name)) list.push(name)
    groups.set(label, list)
  }
  // `variants` come from the at-rules around the items; `parent` is the whole
  // selector of the rule they are in.
  const walk = (items, variants, parent) => {
    const declarations = items.filter((item) => item.type === 'declaration')
    if (declarations.length > 0) {
      const single = parent !== '' && !parent.includes(',')
      const { base, variants: own } = single
        ? selectorVariants(parent)
        : { base: parent, variants: [] }
      add(base, [...variants, ...own], declarations)
    }
    for (const item of items) {
      if (item.type === 'statement') skipped.push(item.text.split(/\s/)[0])
      if (item.type !== 'rule') continue
      if (item.atRule) {
        const variant = atRuleVariant(item.head)
        if (variant) walk(item.children, [...variants, variant], parent)
        else skipped.push(item.head)
      } else {
        // A nested rule's selector is written out in full, as CSS nesting reads it.
        const nested = item.head.includes('&')
          ? item.head.replace(/&/g, parent)
          : parent
            ? `${parent} ${item.head}`
            : item.head
        walk(item.children, variants, nested)
      }
    }
  }
  walk(cssTree(text), [], '')
  const blocks = [...groups].map(([label, classes]) =>
    label ? `/* ${label} */\n${classes.join(' ')}` : classes.join(' '),
  )
  if (skipped.length > 0) {
    blocks.push(`/* Not converted, keep these in your CSS: ${[...new Set(skipped)].join(', ')} */`)
  }
  return blocks.join('\n\n')
}
