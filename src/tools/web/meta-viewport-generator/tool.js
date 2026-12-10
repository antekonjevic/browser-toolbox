// The viewport meta tag: how a phone lays a page out and lets people zoom it.
import { ToolError } from '#toolkit/tool-error.js'

export const outputs = [{ id: 'meaning', label: 'What it does', wide: true }]
export const outputLabel = 'Tag'

const NOT_SET = { value: '', label: 'Not set' }
const SCALE = { min: 0.1, max: 10, optional: true }

export const fields = [
  {
    id: 'width',
    type: 'select',
    label: 'Width of the page',
    data: [
      { value: 'device-width', label: 'The width of the screen (device-width)' },
      { value: 'fixed', label: 'A fixed number of pixels' },
      NOT_SET,
    ],
    default: 'device-width',
  },
  {
    id: 'pixels',
    type: 'number',
    label: 'Pixels',
    default: 1024,
    min: 1,
    max: 10_000,
    integer: true,
    show: ({ width }) => width === 'fixed',
  },
  {
    id: 'initialScale',
    type: 'number',
    label: 'Zoom when the page opens (initial-scale)',
    default: 1,
    ...SCALE,
  },
  {
    id: 'minimumScale',
    type: 'number',
    label: 'Furthest zoom out (minimum-scale)',
    default: null,
    ...SCALE,
  },
  {
    id: 'maximumScale',
    type: 'number',
    label: 'Furthest zoom in (maximum-scale)',
    default: null,
    ...SCALE,
  },
  { id: 'zoom', type: 'switch', label: 'Visitors may zoom (user-scalable)', default: true },
  {
    id: 'fit',
    type: 'select',
    label: 'Around a notch and rounded corners (viewport-fit)',
    data: [
      NOT_SET,
      { value: 'contain', label: 'Stay clear of them (contain)' },
      { value: 'cover', label: 'Fill the whole screen (cover)' },
    ],
    default: '',
  },
  {
    id: 'widget',
    type: 'select',
    label: 'When the on-screen keyboard opens (interactive-widget)',
    data: [
      NOT_SET,
      { value: 'resizes-visual', label: 'It covers the page; the layout stays (resizes-visual)' },
      { value: 'resizes-content', label: 'The layout shrinks to fit (resizes-content)' },
      { value: 'overlays-content', label: 'It lies on top; nothing changes (overlays-content)' },
    ],
    default: '',
  },
]

const percent = (scale) => `${Math.round(scale * 100)}%`
// People must be able to enlarge text to 200% (WCAG 2, success criterion 1.4.4).
const NEEDED_ZOOM = 2
const NO_ZOOM =
  'fails the accessibility rule that text can be enlarged to 200% (WCAG 1.4.4). Safari on the iPhone ignores it and lets people zoom anyway.'

const FIT = {
  contain: 'The page stays clear of a notch and rounded corners.',
  cover:
    'The page reaches under a notch and rounded corners: keep content away from them with the CSS values env(safe-area-inset-top) and its three siblings.',
}
const WIDGET = {
  'resizes-visual':
    'The on-screen keyboard covers the bottom of the page and the layout stays as it is.',
  'resizes-content': 'When the on-screen keyboard opens, the layout shrinks to the space left.',
  'overlays-content': 'The on-screen keyboard lies on top of the page and nothing resizes.',
}

export function build({ width, pixels, initialScale, minimumScale, maximumScale, ...values }) {
  if (minimumScale !== null && maximumScale !== null && minimumScale > maximumScale) {
    throw new ToolError('The furthest zoom out is larger than the furthest zoom in. Swap them.')
  }
  const parts = []
  const meaning = []
  const add = (part, sentence) => {
    parts.push(part)
    meaning.push(sentence)
  }
  if (width === 'device-width') {
    add(
      'width=device-width',
      'The page is laid out as wide as the screen, so it reads without zooming.',
    )
  }
  if (width === 'fixed') {
    add(
      `width=${pixels}`,
      `The page is laid out ${pixels} pixels wide and scaled to fit the screen.`,
    )
  }
  if (initialScale !== null) {
    add(
      `initial-scale=${initialScale}`,
      initialScale === 1
        ? 'It opens at its natural size.'
        : `It opens zoomed to ${percent(initialScale)}.`,
    )
  }
  if (minimumScale !== null) {
    add(`minimum-scale=${minimumScale}`, `Visitors can zoom out to ${percent(minimumScale)}.`)
  }
  if (maximumScale !== null) {
    add(
      `maximum-scale=${maximumScale}`,
      `Visitors can zoom in to ${percent(maximumScale)}${maximumScale < NEEDED_ZOOM && values.zoom ? `. A limit under 200% ${NO_ZOOM}` : '.'}`,
    )
  }
  if (!values.zoom) add('user-scalable=no', `Zooming is switched off, which ${NO_ZOOM}`)
  if (values.fit) add(`viewport-fit=${values.fit}`, FIT[values.fit])
  if (values.widget) add(`interactive-widget=${values.widget}`, WIDGET[values.widget])
  if (parts.length === 0) {
    throw new ToolError(
      'Choose at least one setting. Without the tag, a phone lays the page out about 980 pixels wide and shrinks it to fit.',
    )
  }
  return {
    text: `<meta name="viewport" content="${parts.join(', ')}">`,
    meaning: meaning.join(' '),
  }
}

export const examples = [
  {
    values: {},
    output: {
      text: '<meta name="viewport" content="width=device-width, initial-scale=1">',
      meaning:
        'The page is laid out as wide as the screen, so it reads without zooming. It opens at its natural size.',
    },
  },
  {
    values: { fit: 'cover', widget: 'resizes-content' },
    output: {
      text: '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">',
      meaning:
        'The page is laid out as wide as the screen, so it reads without zooming. It opens at its natural size. The page reaches under a notch and rounded corners: keep content away from them with the CSS values env(safe-area-inset-top) and its three siblings. When the on-screen keyboard opens, the layout shrinks to the space left.',
    },
  },
  {
    values: { maximumScale: 1, zoom: false },
    output: {
      text: '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">',
      meaning:
        'The page is laid out as wide as the screen, so it reads without zooming. It opens at its natural size. Visitors can zoom in to 100%. Zooming is switched off, which fails the accessibility rule that text can be enlarged to 200% (WCAG 1.4.4). Safari on the iPhone ignores it and lets people zoom anyway.',
    },
  },
  {
    values: {
      width: 'fixed',
      pixels: 1280,
      initialScale: 0.5,
      minimumScale: 0.25,
      maximumScale: 1.5,
    },
    output: {
      text: '<meta name="viewport" content="width=1280, initial-scale=0.5, minimum-scale=0.25, maximum-scale=1.5">',
      meaning:
        'The page is laid out 1280 pixels wide and scaled to fit the screen. It opens zoomed to 50%. Visitors can zoom out to 25%. Visitors can zoom in to 150%. A limit under 200% fails the accessibility rule that text can be enlarged to 200% (WCAG 1.4.4). Safari on the iPhone ignores it and lets people zoom anyway.',
    },
  },
  {
    values: {
      width: '',
      initialScale: null,
      maximumScale: 5,
      fit: 'contain',
      widget: 'resizes-visual',
    },
    output: {
      text: '<meta name="viewport" content="maximum-scale=5, viewport-fit=contain, interactive-widget=resizes-visual">',
      meaning:
        'Visitors can zoom in to 500%. The page stays clear of a notch and rounded corners. The on-screen keyboard covers the bottom of the page and the layout stays as it is.',
    },
  },
  {
    values: {
      width: '',
      initialScale: null,
      minimumScale: 1,
      maximumScale: 1,
      widget: 'overlays-content',
    },
    includes: {
      text: '<meta name="viewport" content="minimum-scale=1, maximum-scale=1, interactive-widget=overlays-content">',
    },
  },
]

export const invalid = [
  { values: { width: '', initialScale: null } },
  { values: { minimumScale: 2, maximumScale: 1 } },
]
