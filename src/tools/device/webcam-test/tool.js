// What a running camera says about itself, and how fast its pictures come.
import { aspectRatio, size, tidy } from '#lib/device/screen.js'

// The longer side first.
const SIZES = [
  [320, 240, 'QVGA'],
  [640, 360, 'nHD (360p)'],
  [640, 480, 'VGA (480p)'],
  [1280, 720, 'HD (720p)'],
  [1920, 1080, 'Full HD (1080p)'],
  [2560, 1440, 'QHD (1440p)'],
  [3840, 2160, '4K UHD (2160p)'],
]

const FACING = {
  user: 'Front: it looks at you',
  environment: 'Back: it looks away from you',
  left: 'To your left',
  right: 'To your right',
}

/** Counts pictures to measure how many arrive in a second. */
export const METER = { since: null, frames: 0, rate: null }

/**
 * The meter after one more picture, shown at `now` (milliseconds). A new rate
 * is worked out once a second has passed.
 */
export function frameSeen(meter, now) {
  if (meter.since === null) return { ...meter, since: now }
  const frames = meter.frames + 1
  const passed = now - meter.since
  if (passed < 1000) return { ...meter, frames }
  return { since: now, frames: 0, rate: (frames * 1000) / passed }
}

export const outputs = [
  { id: 'size', label: 'Picture size' },
  { id: 'megapixels', label: 'Megapixels' },
  { id: 'ratio', label: 'Aspect ratio' },
  { id: 'rate', label: 'Frame rate, as the camera says' },
  { id: 'measured', label: 'Frame rate, measured' },
  { id: 'facing', label: 'Facing' },
  { id: 'camera', label: 'Camera', wide: true },
]

const perSecond = (rate) => `${tidy(rate, 1)} frames per second`

/**
 * The facts of a running camera. `reading` holds the width and height of the
 * picture, `frameRate` and `facing` as the camera reports them, `measured`
 * (pictures per second, counted) and the camera's `label`; whatever is not
 * known yet is left out.
 */
export function describe({ width, height, frameRate, measured, facing, label }) {
  const known = width > 0 && height > 0
  const [long, short] = [Math.max(width, height), Math.min(width, height)]
  const name = SIZES.find(([w, h]) => w === long && h === short)?.[2]
  return {
    size: known ? `${size(width, height)} pixels${name ? `, ${name}` : ''}` : undefined,
    megapixels: known ? tidy((width * height) / 1e6, 2) : undefined,
    ratio: known ? aspectRatio(width, height) : undefined,
    rate: frameRate > 0 ? perSecond(frameRate) : undefined,
    measured: measured > 0 ? perSecond(measured) : undefined,
    facing: FACING[facing],
    camera: label || 'The browser gives no name for this camera.',
  }
}

export const examples = [
  {
    reading: {
      width: 1280,
      height: 720,
      frameRate: 30,
      measured: 29.94,
      facing: 'user',
      label: 'FaceTime HD Camera',
    },
    output: {
      size: '1280 × 720 pixels, HD (720p)',
      megapixels: '0.92',
      ratio: '16:9',
      rate: '30 frames per second',
      measured: '29.9 frames per second',
      facing: 'Front: it looks at you',
      camera: 'FaceTime HD Camera',
    },
  },
  {
    // A phone held upright, on its back camera.
    reading: { width: 1080, height: 1920, frameRate: 29.97, facing: 'environment', label: '' },
    output: {
      size: '1080 × 1920 pixels, Full HD (1080p)',
      megapixels: '2.07',
      ratio: '9:16',
      rate: '30 frames per second',
      measured: undefined,
      facing: 'Back: it looks away from you',
      camera: 'The browser gives no name for this camera.',
    },
  },
  {
    reading: { width: 1552, height: 1552, frameRate: 15, measured: 14.2, label: 'USB camera' },
    output: {
      size: '1552 × 1552 pixels',
      megapixels: '2.41',
      ratio: '1:1',
      rate: '15 frames per second',
      measured: '14.2 frames per second',
      facing: undefined,
      camera: 'USB camera',
    },
  },
  {
    // Just switched on: the first picture has not arrived.
    reading: { width: 0, height: 0, label: 'USB camera' },
    output: {
      size: undefined,
      megapixels: undefined,
      ratio: undefined,
      rate: undefined,
      measured: undefined,
      facing: undefined,
      camera: 'USB camera',
    },
  },
]
