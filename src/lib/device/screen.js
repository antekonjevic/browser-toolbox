// What a browser window knows about the screen it is on and about itself.

/**
 * The numbers a window gives about its screen and its own size, all in CSS
 * pixels: { screenWidth, screenHeight, availWidth, availHeight, colorDepth,
 * ratio, innerWidth, innerHeight, clientWidth, clientHeight, outerWidth,
 * outerHeight, pinch }. `ratio` is the device pixel ratio and `pinch` how far
 * the page is zoomed with two fingers (1 is not at all).
 */
export function readWindow(win) {
  const { screen, document } = win
  return {
    screenWidth: screen.width,
    screenHeight: screen.height,
    availWidth: screen.availWidth,
    availHeight: screen.availHeight,
    colorDepth: screen.colorDepth,
    ratio: win.devicePixelRatio || 1,
    innerWidth: win.innerWidth,
    innerHeight: win.innerHeight,
    clientWidth: document.documentElement.clientWidth,
    clientHeight: document.documentElement.clientHeight,
    outerWidth: win.outerWidth,
    outerHeight: win.outerHeight,
    pinch: win.visualViewport?.scale ?? 1,
  }
}

/** "1920 × 1080" */
export const size = (width, height) => `${width} × ${height}`

/** A number without the noise of floating point: 1.25, 2, 2.625. */
export const tidy = (number, places = 3) => String(Number(number.toFixed(places)))

// The longer side first.
const RESOLUTIONS = [
  [1024, 768, 'XGA'],
  [1280, 720, 'HD (720p)'],
  [1280, 800, 'WXGA'],
  [1366, 768, 'HD (WXGA)'],
  [1440, 900, 'WXGA+'],
  [1600, 900, 'HD+'],
  [1680, 1050, 'WSXGA+'],
  [1920, 1080, 'Full HD (1080p)'],
  [1920, 1200, 'WUXGA'],
  [2560, 1080, 'Ultrawide Full HD'],
  [2560, 1440, 'QHD (1440p)'],
  [2560, 1600, 'WQXGA'],
  [3440, 1440, 'Ultrawide QHD'],
  [3840, 2160, '4K UHD (2160p)'],
  [5120, 2880, '5K'],
  [7680, 4320, '8K UHD'],
]

/**
 * The pixels a screen really has: its size in CSS pixels times the pixel
 * ratio. Operating systems round the CSS size, so a result within two pixels
 * of a usual resolution is taken to be that one. Gives { width, height, name },
 * with `name` null for a resolution that has no name.
 */
export function physicalPixels(width, height, ratio) {
  const [long, short] = [width, height].map((side) => side * ratio).sort((a, b) => b - a)
  const known = RESOLUTIONS.find(([w, h]) => Math.abs(w - long) <= 2 && Math.abs(h - short) <= 2)
  const [w, h] = known ?? [Math.round(long), Math.round(short)]
  const upright = height > width
  return { width: upright ? h : w, height: upright ? w : h, name: known?.[2] ?? null }
}

const USUAL_SHAPES = [
  [1, 1],
  [5, 4],
  [4, 3],
  [3, 2],
  [16, 10],
  [16, 9],
  [18, 9],
  [19.5, 9],
  [20, 9],
  [21, 9],
  [32, 9],
]

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b))

/**
 * The shape of a rectangle as people say it: "16:9", "about 16:9" when it is
 * within three in a hundred of a usual shape, and "1.85:1" otherwise. An
 * upright rectangle is "9:16".
 */
export function aspectRatio(width, height) {
  const [long, short] = [Math.max(width, height), Math.min(width, height)]
  const say = (a, b) => (height > width ? `${b}:${a}` : `${a}:${b}`)
  const exact = USUAL_SHAPES.find(([a, b]) => a * short === b * long)
  if (exact) return say(...exact)
  const divisor = gcd(long, short)
  if (Number.isInteger(divisor) && long / divisor <= 32) return say(long / divisor, short / divisor)
  const off = ([a, b]) => Math.abs(long / short / (a / b) - 1)
  const nearest = USUAL_SHAPES.reduce((best, shape) => (off(shape) < off(best) ? shape : best))
  return off(nearest) <= 0.03 ? `about ${say(...nearest)}` : say(tidy(long / short, 2), 1)
}

/** The widths at which the layouts of two CSS frameworks change, smallest first. */
export const BREAKPOINTS = {
  bootstrap: [
    ['sm', 576],
    ['md', 768],
    ['lg', 992],
    ['xl', 1200],
    ['xxl', 1400],
  ],
  tailwind: [
    ['sm', 640],
    ['md', 768],
    ['lg', 1024],
    ['xl', 1280],
    ['2xl', 1536],
  ],
}

/** The largest breakpoint a width has reached: "lg (992 px and up)", or "below sm (under 576 px)". */
export function breakpointAt(width, steps) {
  const reached = steps.filter(([, from]) => width >= from).at(-1)
  return reached
    ? `${reached[0]} (${reached[1]} px and up)`
    : `below ${steps[0][0]} (under ${steps[0][1]} px)`
}
