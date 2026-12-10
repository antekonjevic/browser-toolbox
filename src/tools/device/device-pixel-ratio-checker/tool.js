import { tidy } from '#lib/device/screen.js'

export const hint =
  'Read from your browser as the page opens. Zoom the page or move the window to another screen, and the number follows.'
export const outputLabel = 'In code'

export const outputs = [
  { id: 'ratio', label: 'Device pixel ratio' },
  { id: 'dots', label: 'Resolution in CSS' },
  { id: 'image', label: 'Image the browser takes' },
  { id: 'meaning', label: 'What it means', wide: true },
]

/** What a reading of the window (readWindow) says about the pixel ratio. */
export function describe({ ratio }) {
  const written = tidy(ratio)
  // Of the images on offer, a browser takes the first that is sharp enough.
  const image = Math.min(Math.max(Math.ceil(ratio), 1), 3)
  const area = tidy(ratio * ratio, 2)
  const values = {
    ratio: written,
    dots: `${written}dppx, or ${tidy(ratio * 96, 1)} dpi`,
    image: `${image}x`,
    meaning:
      ratio === 1
        ? 'One CSS pixel is one pixel of the screen.'
        : `One CSS pixel is ${written} ${ratio < 1 ? 'of a pixel' : 'pixels'} of the screen each way, so a square of 1 px covers ${area} pixels. A sharp image needs ${written} times its shown width and height.`,
  }
  const text = [
    '/* CSS: for screens this sharp or sharper */',
    `@media (min-resolution: ${written}dppx) {`,
    '}',
    '',
    `<!-- HTML: here the browser takes the ${image}x image -->`,
    '<img src="photo.png" srcset="photo.png 1x, photo@2x.png 2x, photo@3x.png 3x" alt="">',
    '',
    '// JavaScript',
    `window.devicePixelRatio // ${written}`,
    `window.matchMedia('(min-resolution: 2dppx)').matches // ${ratio >= 2}`,
  ].join('\n')
  return { ...values, text }
}

export const examples = [
  {
    reading: { ratio: 2 },
    output: {
      ratio: '2',
      dots: '2dppx, or 192 dpi',
      image: '2x',
      meaning:
        'One CSS pixel is 2 pixels of the screen each way, so a square of 1 px covers 4 pixels. A sharp image needs 2 times its shown width and height.',
      text: '/* CSS: for screens this sharp or sharper */\n@media (min-resolution: 2dppx) {\n}\n\n<!-- HTML: here the browser takes the 2x image -->\n<img src="photo.png" srcset="photo.png 1x, photo@2x.png 2x, photo@3x.png 3x" alt="">\n\n// JavaScript\nwindow.devicePixelRatio // 2\nwindow.matchMedia(\'(min-resolution: 2dppx)\').matches // true',
    },
  },
  {
    reading: { ratio: 1 },
    output: {
      ratio: '1',
      dots: '1dppx, or 96 dpi',
      image: '1x',
      meaning: 'One CSS pixel is one pixel of the screen.',
    },
  },
  {
    // Windows at 125%, or a page zoomed to 125%.
    reading: { ratio: 1.25 },
    output: {
      ratio: '1.25',
      dots: '1.25dppx, or 120 dpi',
      image: '2x',
      meaning:
        'One CSS pixel is 1.25 pixels of the screen each way, so a square of 1 px covers 1.56 pixels. A sharp image needs 1.25 times its shown width and height.',
    },
  },
  {
    reading: { ratio: 2.625 },
    output: { ratio: '2.625', dots: '2.625dppx, or 252 dpi', image: '3x' },
  },
  {
    // A page zoomed out to 50%.
    reading: { ratio: 0.5 },
    output: {
      ratio: '0.5',
      image: '1x',
      meaning:
        'One CSS pixel is 0.5 of a pixel of the screen each way, so a square of 1 px covers 0.25 pixels. A sharp image needs 0.5 times its shown width and height.',
    },
  },
  { reading: { ratio: 4 }, output: { ratio: '4', image: '3x', dots: '4dppx, or 384 dpi' } },
]
