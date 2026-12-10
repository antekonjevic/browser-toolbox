// A see-through panel that blurs what is behind it.
import { cssNumber, cssRule, fadedColor, px } from '#lib/color/css.js'

export const outputLabel = 'CSS'
export const preview = { height: 260 }

export const fields = [
  { id: 'color', type: 'color', label: 'Color of the glass', default: '#ffffff' },
  {
    id: 'opacity',
    type: 'number',
    label: 'Opacity of the glass',
    default: 20,
    min: 0,
    max: 100,
    suffix: '%',
  },
  { id: 'blur', type: 'number', label: 'Blur', default: 12, min: 0, max: 100, suffix: 'px' },
  {
    id: 'saturation',
    type: 'number',
    label: 'Saturation of what is behind',
    default: 150,
    min: 0,
    max: 400,
    suffix: '%',
  },
  {
    id: 'border',
    type: 'number',
    label: 'Opacity of the border',
    default: 30,
    min: 0,
    max: 100,
    suffix: '%',
  },
  {
    id: 'radius',
    type: 'number',
    label: 'Corner radius',
    default: 16,
    min: 0,
    max: 200,
    suffix: 'px',
  },
  { id: 'shadow', type: 'switch', label: 'Soft shadow', default: true },
]

export function build({ color, opacity, blur, saturation, border, radius, shadow }) {
  const filters = [
    ...(blur === 0 ? [] : [`blur(${px(blur)})`]),
    ...(saturation === 100 ? [] : [`saturate(${cssNumber(saturation)}%)`]),
  ]
  const filter = filters.join(' ') || 'none'
  return {
    text: cssRule('.glass', [
      ['background', fadedColor(color, 'The color of the glass', opacity)],
      // Safari up to version 17 knows the property only with its prefix.
      ['-webkit-backdrop-filter', filter],
      ['backdrop-filter', filter],
      ...(border === 0
        ? []
        : [['border', `1px solid ${fadedColor(color, 'The color of the glass', border)}`]]),
      ['border-radius', px(radius)],
      ...(shadow ? [['box-shadow', '0 8px 32px rgb(0 0 0 / 0.15)']] : []),
    ]),
    html: '<div class="glass">Frosted glass</div>',
    stage:
      'body { background: radial-gradient(circle at 22% 28%, #ffd43b 0 17%, transparent 18%), ' +
      'radial-gradient(circle at 76% 72%, #ff6b6b 0 21%, transparent 22%), linear-gradient(135deg, #4c6ef5, #be4bdb); } ' +
      '.glass { width: 220px; padding: 28px 24px; color: #fff; font-weight: 600; text-align: center; }',
  }
}

export const examples = [
  {
    values: { color: '#ffffff', opacity: 20, blur: 12, saturation: 150, border: 30, radius: 16 },
    includes: {
      text: '.glass {\n  background: rgb(255 255 255 / 0.2);\n  -webkit-backdrop-filter: blur(12px) saturate(150%);\n  backdrop-filter: blur(12px) saturate(150%);\n  border: 1px solid rgb(255 255 255 / 0.3);\n  border-radius: 16px;\n  box-shadow: 0 8px 32px rgb(0 0 0 / 0.15);\n}',
    },
  },
  {
    values: {
      color: '#212529',
      opacity: 45,
      blur: 0,
      saturation: 100,
      border: 0,
      radius: 0,
      shadow: false,
    },
    includes: {
      text: '.glass {\n  background: rgb(33 37 41 / 0.45);\n  -webkit-backdrop-filter: none;\n  backdrop-filter: none;\n  border-radius: 0;\n}',
    },
  },
  {
    values: { color: '#fff', opacity: 100, blur: 4.5, saturation: 100, border: 100, radius: 8 },
    includes: {
      text: '.glass {\n  background: #ffffff;\n  -webkit-backdrop-filter: blur(4.5px);\n  backdrop-filter: blur(4.5px);\n  border: 1px solid #ffffff;\n  border-radius: 8px;\n  box-shadow: 0 8px 32px rgb(0 0 0 / 0.15);\n}',
    },
  },
  {
    values: { blur: 0, saturation: 180 },
    includes: {
      text: '.glass {\n  background: rgb(255 255 255 / 0.2);\n  -webkit-backdrop-filter: saturate(180%);\n  backdrop-filter: saturate(180%);\n  border: 1px solid rgb(255 255 255 / 0.3);\n  border-radius: 16px;\n  box-shadow: 0 8px 32px rgb(0 0 0 / 0.15);\n}',
    },
  },
]

export const invalid = [{ values: { color: 'white' } }]
