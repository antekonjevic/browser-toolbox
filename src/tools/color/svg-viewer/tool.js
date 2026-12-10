// What an SVG image says about itself, and the image made ready to draw.
import { formatSize } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  {
    id: 'svg',
    type: 'textarea',
    label: 'SVG code',
    default: '',
    rows: 6,
    required: true,
    placeholder: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">…</svg>',
  },
  {
    id: 'background',
    type: 'segmented',
    label: 'Background',
    data: [
      { value: 'checks', label: 'Checks' },
      { value: 'white', label: 'White' },
      { value: 'dark', label: 'Dark' },
    ],
    default: 'checks',
  },
]

export const outputs = [
  { id: 'size', label: 'Size as written' },
  { id: 'viewBox', label: 'viewBox' },
  { id: 'weight', label: 'Weight of the code' },
  { id: 'elements', label: 'Elements' },
  { id: 'notes', label: 'Notes', wide: true },
]

// The opening tag of the image; a ">" inside a quoted value does not end it.
const ROOT = /<svg(?=[\s>/])(?:[^>"']|"[^"]*"|'[^']*')*>/i
// All that may stand before it in a file.
const PROLOG = /^(?:\s|<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE(?:[^>[]|\[[^\]]*\])*>)*$/i
const COMMENT = /<!--[\s\S]*?-->/g

/** A length that is a plain number of pixels, or null. */
function pixels(text) {
  const match = /^\s*(\d+(?:\.\d+)?|\.\d+)(?:px)?\s*$/.exec(text ?? '')
  return match && Number(match[1]) > 0 ? Number(match[1]) : null
}

export function build({ svg, background }) {
  const code = svg.replace(/^\u{FEFF}/u, '').trim()
  const root = ROOT.exec(code)
  if (!root || !PROLOG.test(code.slice(0, root.index))) {
    throw new ToolError('This is not an SVG image: the code must start with an <svg> tag.')
  }
  const [tag] = root
  const attribute = (name) => {
    const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag)
    return match ? (match[1] ?? match[2]).trim() : null
  }
  const [width, height, viewBox] = [attribute('width'), attribute('height'), attribute('viewBox')]
  const box = (viewBox ?? '').split(/[\s,]+/).map(Number)
  const boxed = box.length === 4 && box.every(Number.isFinite) && box[2] > 0 && box[3] > 0

  // As a file an image needs its namespaces; pasted from a web page it often has none.
  const notes = []
  let added = ''
  if (attribute('xmlns') === null) {
    added += ' xmlns="http://www.w3.org/2000/svg"'
    notes.push(
      'The xmlns attribute was missing, and a file is not drawn without it. It is added here.',
    )
  }
  if (/\sxlink:href\s*=/i.test(code) && attribute('xmlns:xlink') === null) {
    added += ' xmlns:xlink="http://www.w3.org/1999/xlink"'
    notes.push('The xmlns:xlink attribute was missing for xlink:href. It is added here.')
  }
  const plain = code.replace(COMMENT, '')
  if (/<script[\s>]/i.test(plain) || /\son[a-z]+\s*=/i.test(plain)) {
    notes.push(
      'It has a script or an event handler. Neither runs here, nor where the image is shown with <img>.',
    )
  }
  if (
    /(?:href|src)\s*=\s*["']\s*(?:https?:)?\/\//i.test(plain) ||
    /url\(\s*["']?\s*(?:https?:)?\/\//i.test(plain)
  ) {
    notes.push(
      'It refers to files on other sites. They are not loaded here, nor where the image is shown with <img>.',
    )
  }
  return {
    size: width || height ? `${width ?? 'auto'} × ${height ?? 'auto'}` : 'Not set',
    viewBox: viewBox ?? 'Not set',
    weight: formatSize(new TextEncoder().encode(svg).length),
    // The <svg> tag itself is always one of them.
    elements: plain.match(/<[a-z][\w:.-]*/gi).length,
    notes: notes.join(' ') || 'None.',
    image: `${code.slice(0, root.index + 4)}${added}${code.slice(root.index + 4)}`,
    // The size to draw a PNG at: as written, else that of the viewBox, else what browsers take.
    width: pixels(width) ?? (boxed ? box[2] : 300),
    height: pixels(height) ?? (boxed ? box[3] : 150),
    background,
  }
}

const ARROW =
  '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#1c7ed6" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>'

export const examples = [
  {
    values: { svg: ARROW },
    output: {
      size: '48 × 48',
      viewBox: '0 0 24 24',
      weight: '203 bytes',
      elements: 3,
      notes: 'None.',
      image: ARROW,
      width: 48,
      height: 48,
      background: 'checks',
    },
  },
  {
    values: {
      svg: '\u{FEFF}<?xml version="1.0"?>\n<!-- a dot -->\n<!DOCTYPE svg>\n<svg viewBox="0,0,10,20"><use xlink:href="#a"/><circle id="a" r="5" onclick="go()"/><!-- <rect/> --></svg>',
      background: 'dark',
    },
    output: {
      size: 'Not set',
      viewBox: '0,0,10,20',
      weight: '161 bytes',
      elements: 3,
      notes:
        'The xmlns attribute was missing, and a file is not drawn without it. It is added here. The xmlns:xlink attribute was missing for xlink:href. It is added here. It has a script or an event handler. Neither runs here, nor where the image is shown with <img>.',
      image:
        '<?xml version="1.0"?>\n<!-- a dot -->\n<!DOCTYPE svg>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0,0,10,20"><use xlink:href="#a"/><circle id="a" r="5" onclick="go()"/><!-- <rect/> --></svg>',
      width: 10,
      height: 20,
      background: 'dark',
    },
  },
  {
    values: {
      svg: `<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' width='100%' height="2em" data-note="a > b"><script>1</script><image xlink:href="https://example.com/a.png"/></svg>`,
    },
    includes: {
      size: '100% × 2em',
      viewBox: 'Not set',
      elements: 3,
      notes:
        'It has a script or an event handler. Neither runs here, nor where the image is shown with <img>. It refers to files on other sites. They are not loaded here, nor where the image is shown with <img>.',
      width: 300,
      height: 150,
    },
  },
  {
    values: {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="80px" viewBox="0 0 0 0"><rect fill="url(//example.com/p.svg#a)"/></svg>',
    },
    includes: { size: '80px × auto', width: 80, height: 150, elements: 2 },
  },
  {
    values: { svg: '<svg xmlns="http://www.w3.org/2000/svg" height=".5" viewBox="0 0 4"/>' },
    includes: { size: 'auto × .5', width: 300, height: 0.5, notes: 'None.' },
  },
]

export const invalid = [
  { values: { svg: '<div>text</div>' } },
  { values: { svg: 'hello <svg></svg>' } },
  { values: { svg: '<svgx/>' } },
  { values: { svg: '<!-- <svg/> -->' } },
]
