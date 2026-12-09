// CSS declarations as JavaScript style objects, the way React and CSS-in-JS
// libraries write them: camelCase keys, and numbers where they mean the same
// as the CSS text.

// Properties whose plain numbers get no "px" added.
const UNITLESS = new Set([
  'animationIterationCount',
  'aspectRatio',
  'borderImageOutset',
  'borderImageSlice',
  'borderImageWidth',
  'columnCount',
  'columns',
  'fillOpacity',
  'flex',
  'flexGrow',
  'flexShrink',
  'floodOpacity',
  'fontWeight',
  'gridArea',
  'gridColumn',
  'gridColumnEnd',
  'gridColumnStart',
  'gridRow',
  'gridRowEnd',
  'gridRowStart',
  'lineClamp',
  'lineHeight',
  'opacity',
  'order',
  'orphans',
  'scale',
  'stopOpacity',
  'strokeDasharray',
  'strokeDashoffset',
  'strokeMiterlimit',
  'strokeOpacity',
  'strokeWidth',
  'tabSize',
  'widows',
  'zIndex',
  'zoom',
])

/** font-size → fontSize, -webkit-box → WebkitBox, -ms-flex → msFlex; --custom stays. */
export function styleKey(property) {
  if (property.startsWith('--')) return property
  return property
    .replace(/^-ms-/, 'ms-')
    .replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase())
}

/** A number where the library would write the same CSS for it, else the text. */
export function styleValue(property, value) {
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(value)) return value
  const number = Number(value)
  return number === 0 || UNITLESS.has(styleKey(property)) ? number : value
}

/** A JavaScript string literal in single quotes. */
export function jsString(text) {
  const escaped = text
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  return `'${escaped}'`
}

/** An object key: bare when it is a plain identifier, quoted otherwise. */
export const jsKey = (key) => (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : jsString(key))

/** A style value as JavaScript source. */
export const jsValue = (value) => (typeof value === 'number' ? String(value) : jsString(value))
