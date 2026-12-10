import { aspectRatio, physicalPixels, size, tidy } from '#lib/device/screen.js'

export const hint =
  'Read from your browser as the page opens, and again when the window moves to another screen, is zoomed or is turned.'
export const outputLabel = 'To paste into a message'

export const outputs = [
  { id: 'screen', label: 'Screen, in CSS pixels' },
  { id: 'physical', label: 'Physical pixels' },
  { id: 'name', label: 'Known as' },
  { id: 'ratio', label: 'Pixel ratio' },
  { id: 'shape', label: 'Aspect ratio' },
  { id: 'available', label: 'Without taskbar or dock' },
  { id: 'colors', label: 'Color depth' },
  { id: 'orientation', label: 'Orientation' },
]

/** What a reading of the window (readWindow) says about the screen. */
export function describe(reading) {
  const { screenWidth, screenHeight, ratio } = reading
  const real = physicalPixels(screenWidth, screenHeight, ratio)
  const values = {
    screen: size(screenWidth, screenHeight),
    physical: size(real.width, real.height),
    name: real.name,
    ratio: tidy(ratio),
    shape: aspectRatio(screenWidth, screenHeight),
    available: size(reading.availWidth, reading.availHeight),
    colors: `${reading.colorDepth}-bit`,
    orientation: screenHeight > screenWidth ? 'Portrait' : 'Landscape',
  }
  const text = [
    `Screen: ${values.screen} CSS pixels`,
    `Physical pixels: ${values.physical}${real.name ? ` (${real.name})` : ''}`,
    `Device pixel ratio: ${values.ratio}`,
    `Aspect ratio: ${values.shape}`,
    `Available: ${values.available} CSS pixels`,
    `Color depth: ${values.colors}`,
    `Orientation: ${values.orientation.toLowerCase()}`,
  ].join('\n')
  return { ...values, text }
}

const READING = {
  screenWidth: 1920,
  screenHeight: 1080,
  availWidth: 1920,
  availHeight: 1040,
  colorDepth: 24,
  ratio: 1,
}

export const examples = [
  {
    reading: READING,
    output: {
      screen: '1920 × 1080',
      physical: '1920 × 1080',
      name: 'Full HD (1080p)',
      ratio: '1',
      shape: '16:9',
      available: '1920 × 1040',
      colors: '24-bit',
      orientation: 'Landscape',
      text: 'Screen: 1920 × 1080 CSS pixels\nPhysical pixels: 1920 × 1080 (Full HD (1080p))\nDevice pixel ratio: 1\nAspect ratio: 16:9\nAvailable: 1920 × 1040 CSS pixels\nColor depth: 24-bit\nOrientation: landscape',
    },
  },
  {
    // A laptop with a screen of 3024 × 1964 that shows everything twice as large.
    reading: { ...READING, screenWidth: 1512, screenHeight: 982, availHeight: 944, ratio: 2 },
    output: {
      screen: '1512 × 982',
      physical: '3024 × 1964',
      name: null,
      ratio: '2',
      shape: 'about 3:2',
      colors: '24-bit',
    },
  },
  {
    // A phone held upright.
    reading: {
      screenWidth: 390,
      screenHeight: 844,
      availWidth: 390,
      availHeight: 844,
      colorDepth: 30,
      ratio: 3,
    },
    output: {
      screen: '390 × 844',
      physical: '1170 × 2532',
      shape: 'about 9:19.5',
      colors: '30-bit',
      orientation: 'Portrait',
    },
  },
  {
    // Windows at 150% on a screen of 2560 × 1440.
    reading: { ...READING, screenWidth: 1707, screenHeight: 960, availHeight: 912, ratio: 1.5 },
    output: { screen: '1707 × 960', physical: '2560 × 1440', name: 'QHD (1440p)', ratio: '1.5' },
  },
]
