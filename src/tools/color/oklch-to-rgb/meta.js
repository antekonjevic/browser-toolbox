export default {
  slug: 'oklch-to-rgb',
  title: 'OKLCH to RGB',
  description:
    'Convert OKLCH colors to RGB values from 0 to 255. Colors outside sRGB lose chroma until they fit, keeping lightness and hue, and are marked.',
  kind: 'transform',
  keywords: [
    'oklch to rgb',
    'oklch to rgba',
    'oklch converter',
    'oklch gamut',
    'css oklch',
    'color converter',
    'css color',
    'color code',
  ],
  related: ['rgb-to-oklch', 'oklch-to-hex', 'oklch-to-hsl', 'hex-to-oklch'],
  inverse: 'rgb-to-oklch',
}
