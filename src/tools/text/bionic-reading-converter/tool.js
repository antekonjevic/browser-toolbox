import { escapeHtml } from '#lib/markup/escape.js'

export const fields = [
  { id: 'text', type: 'textarea', label: 'Text', default: '', required: true, rows: 8 },
  {
    id: 'fixation',
    type: 'select',
    label: 'Bold part of each word',
    data: [
      { value: 'short', label: 'Short: about a third' },
      { value: 'medium', label: 'Medium: about half' },
      { value: 'long', label: 'Long: about two thirds' },
    ],
    default: 'medium',
  },
]

const SHARES = { short: 1 / 3, medium: 1 / 2, long: 2 / 3 }
const WORD = /[\p{L}\p{M}\p{N}]+/gu

/** The text as runs of { text, bold }: the start of every word is bold. */
export function boldStarts(text, share) {
  const runs = []
  let last = 0
  for (const { 0: word, index } of text.matchAll(WORD)) {
    const letters = Array.from(word)
    const bold = letters.slice(0, Math.max(1, Math.ceil(letters.length * share))).join('')
    if (index > last) runs.push({ text: text.slice(last, index), bold: false })
    runs.push({ text: bold, bold: true })
    last = index + bold.length
  }
  if (last < text.length) runs.push({ text: text.slice(last), bold: false })
  return runs
}

export function build({ text, fixation }) {
  const clean = text.replace(/\r\n?/g, '\n')
  const runs = boldStarts(clean, SHARES[fixation])
  const written = (open, close, escape) =>
    runs.map((run) => (run.bold ? open + escape(run.text) + close : escape(run.text))).join('')
  const html = written('<b>', '</b>', escapeHtml)
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`)
    .join('\n')
  return {
    runs,
    html,
    // Characters that would start Markdown formatting are escaped.
    markdown: written('**', '**', (part) => part.replace(/[\\*_`[\]<>]/g, '\\$&')),
    text: clean,
  }
}

export const examples = [
  {
    values: { text: 'Reading is easier when the eye has an anchor in every word.' },
    output: {
      runs: [
        { text: 'Read', bold: true },
        { text: 'ing ', bold: false },
        { text: 'i', bold: true },
        { text: 's ', bold: false },
        { text: 'eas', bold: true },
        { text: 'ier ', bold: false },
        { text: 'wh', bold: true },
        { text: 'en ', bold: false },
        { text: 'th', bold: true },
        { text: 'e ', bold: false },
        { text: 'ey', bold: true },
        { text: 'e ', bold: false },
        { text: 'ha', bold: true },
        { text: 's ', bold: false },
        { text: 'a', bold: true },
        { text: 'n ', bold: false },
        { text: 'anc', bold: true },
        { text: 'hor ', bold: false },
        { text: 'i', bold: true },
        { text: 'n ', bold: false },
        { text: 'eve', bold: true },
        { text: 'ry ', bold: false },
        { text: 'wo', bold: true },
        { text: 'rd.', bold: false },
      ],
      html: '<p><b>Read</b>ing <b>i</b>s <b>eas</b>ier <b>wh</b>en <b>th</b>e <b>ey</b>e <b>ha</b>s <b>a</b>n <b>anc</b>hor <b>i</b>n <b>eve</b>ry <b>wo</b>rd.</p>',
      markdown:
        '**Read**ing **i**s **eas**ier **wh**en **th**e **ey**e **ha**s **a**n **anc**hor **i**n **eve**ry **wo**rd.',
      text: 'Reading is easier when the eye has an anchor in every word.',
    },
  },
  {
    values: { text: 'A naïve <test> of 2026:\nnew line\n\nNew *paragraph*', fixation: 'long' },
    output: {
      runs: [
        { text: 'A', bold: true },
        { text: ' ', bold: false },
        { text: 'naïv', bold: true },
        { text: 'e <', bold: false },
        { text: 'tes', bold: true },
        { text: 't> ', bold: false },
        { text: 'of', bold: true },
        { text: ' ', bold: false },
        { text: '202', bold: true },
        { text: '6:\n', bold: false },
        { text: 'ne', bold: true },
        { text: 'w ', bold: false },
        { text: 'lin', bold: true },
        { text: 'e\n\n', bold: false },
        { text: 'Ne', bold: true },
        { text: 'w *', bold: false },
        { text: 'paragr', bold: true },
        { text: 'aph*', bold: false },
      ],
      html: '<p><b>A</b> <b>naïv</b>e &lt;<b>tes</b>t&gt; <b>of</b> <b>202</b>6:<br><b>ne</b>w <b>lin</b>e</p>\n<p><b>Ne</b>w *<b>paragr</b>aph*</p>',
      markdown:
        '**A** **naïv**e \\<**tes**t\\> **of** **202**6:\n**ne**w **lin**e\n\n**Ne**w \\***paragr**aph\\*',
      text: 'A naïve <test> of 2026:\nnew line\n\nNew *paragraph*',
    },
  },
  {
    values: { text: 'internationalization of vitamin C', fixation: 'short' },
    output: {
      runs: [
        { text: 'interna', bold: true },
        { text: 'tionalization ', bold: false },
        { text: 'o', bold: true },
        { text: 'f ', bold: false },
        { text: 'vit', bold: true },
        { text: 'amin ', bold: false },
        { text: 'C', bold: true },
      ],
      html: '<p><b>interna</b>tionalization <b>o</b>f <b>vit</b>amin <b>C</b></p>',
      markdown: '**interna**tionalization **o**f **vit**amin **C**',
      text: 'internationalization of vitamin C',
    },
  },
]
