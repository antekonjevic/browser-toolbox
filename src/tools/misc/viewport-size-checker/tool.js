import { BREAKPOINTS, breakpointAt, size, tidy } from '#lib/device/screen.js'

export const hint =
  'Read from your browser as the page opens. Resize the window, zoom or turn the device, and the numbers follow.'
export const outputLabel = 'To paste into a message'

export const outputs = [
  { id: 'viewport', label: 'Viewport, in CSS pixels' },
  { id: 'layout', label: 'Without scrollbars' },
  { id: 'scrollbar', label: 'Scrollbar' },
  { id: 'rem', label: 'Width in rem (of 16 px)' },
  { id: 'bootstrap', label: 'Bootstrap 5 breakpoint' },
  { id: 'tailwind', label: 'Tailwind CSS breakpoint' },
  { id: 'window', label: 'Whole window' },
  { id: 'orientation', label: 'Orientation' },
  { id: 'pinch', label: 'Pinch zoom' },
]

/** What a reading of the window (readWindow) says about the viewport. */
export function describe(reading) {
  const { innerWidth, innerHeight, clientWidth, clientHeight, pinch } = reading
  const bar = innerWidth - clientWidth
  const values = {
    viewport: size(innerWidth, innerHeight),
    layout: size(clientWidth, clientHeight),
    // Phones and Macs draw the scrollbar over the page, where it takes no room.
    scrollbar: bar > 0 ? `${bar} px wide` : 'Takes no room',
    rem: tidy(clientWidth / 16),
    bootstrap: breakpointAt(clientWidth, BREAKPOINTS.bootstrap),
    tailwind: breakpointAt(clientWidth, BREAKPOINTS.tailwind),
    window: size(reading.outerWidth, reading.outerHeight),
    // As the media query sees it: portrait when the height is the width or more.
    orientation: innerHeight >= innerWidth ? 'Portrait' : 'Landscape',
    pinch: pinch === 1 ? 'None' : `${tidy(pinch, 2)} times`,
  }
  const text = [
    `Viewport: ${values.viewport} CSS pixels`,
    `Without scrollbars: ${values.layout} CSS pixels`,
    `Width in rem: ${values.rem}`,
    `Bootstrap 5 breakpoint: ${values.bootstrap}`,
    `Tailwind CSS breakpoint: ${values.tailwind}`,
    `Whole window: ${values.window} CSS pixels`,
    '',
    '/* A media query that holds at this width and wider */',
    `@media (min-width: ${clientWidth}px) {`,
    '}',
  ].join('\n')
  return { ...values, text }
}

const READING = {
  innerWidth: 1280,
  innerHeight: 720,
  clientWidth: 1265,
  clientHeight: 720,
  outerWidth: 1280,
  outerHeight: 800,
  pinch: 1,
}

export const examples = [
  {
    reading: READING,
    output: {
      viewport: '1280 × 720',
      layout: '1265 × 720',
      scrollbar: '15 px wide',
      rem: '79.063',
      bootstrap: 'xl (1200 px and up)',
      tailwind: 'lg (1024 px and up)',
      window: '1280 × 800',
      orientation: 'Landscape',
      pinch: 'None',
      text: 'Viewport: 1280 × 720 CSS pixels\nWithout scrollbars: 1265 × 720 CSS pixels\nWidth in rem: 79.063\nBootstrap 5 breakpoint: xl (1200 px and up)\nTailwind CSS breakpoint: lg (1024 px and up)\nWhole window: 1280 × 800 CSS pixels\n\n/* A media query that holds at this width and wider */\n@media (min-width: 1265px) {\n}',
    },
  },
  {
    // A phone: the scrollbar lies over the page, and two fingers have zoomed in.
    reading: {
      innerWidth: 390,
      innerHeight: 664,
      clientWidth: 390,
      clientHeight: 664,
      outerWidth: 390,
      outerHeight: 844,
      pinch: 2.4567,
    },
    output: {
      viewport: '390 × 664',
      layout: '390 × 664',
      scrollbar: 'Takes no room',
      rem: '24.375',
      bootstrap: 'below sm (under 576 px)',
      tailwind: 'below sm (under 640 px)',
      orientation: 'Portrait',
      pinch: '2.46 times',
    },
  },
  {
    reading: { ...READING, innerWidth: 700, innerHeight: 700, clientWidth: 700 },
    output: { orientation: 'Portrait', bootstrap: 'sm (576 px and up)', rem: '43.75' },
  },
]
