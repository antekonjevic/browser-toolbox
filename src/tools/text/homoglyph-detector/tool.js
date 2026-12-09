import { findHomoglyphs } from '#lib/text/homoglyphs.js'
import { codePointName } from '#lib/text/invisible.js'
import { markParts } from '#toolkit/mark-parts.js'

export const highlightsLabel = 'Your text, with the look-alikes highlighted'
export const placeholder = 'Characters that only look like Latin letters are highlighted here.'
export const outputLabel = 'Text with the look-alikes replaced by Latin letters'

export const fields = [
  {
    id: 'text',
    type: 'textarea',
    label: 'Text, link or name to check',
    default: '',
    required: true,
    rows: 5,
  },
]

export const outputs = [
  { id: 'count', label: 'Look-alike characters' },
  { id: 'words', label: 'Words that contain them' },
  { id: 'scripts', label: 'They come from' },
]

export function build({ text }) {
  const found = findHomoglyphs(text)
  const marks = found.map(({ from, to, char, script, latin }) => ({
    from,
    to,
    mark: `${script} character ${codePointName(char.codePointAt(0))}, looks like the Latin "${latin}"`,
  }))
  // Two hits belong to one word when nothing but letters lies between them.
  let words = 0
  found.forEach((hit, i) => {
    const gap = i === 0 ? ' ' : text.slice(found[i - 1].to, hit.from)
    if (i === 0 || /[^\p{L}\p{M}\p{N}]/u.test(gap)) words++
  })
  let clean = ''
  let last = 0
  for (const { from, to, latin } of found) {
    clean += text.slice(last, from) + latin
    last = to
  }
  return {
    count: found.length,
    words,
    scripts:
      found.length === 0
        ? 'Nothing found'
        : [...new Set(found.map((hit) => hit.script))].join(', '),
    parts: markParts(text, marks),
    text: clean + text.slice(last),
  }
}

const chars = (...codes) => String.fromCodePoint(...codes)

export const examples = [
  {
    // "apple" and "paypal" with a Cyrillic а, "Microsoft" with a Greek ο, a full-width "Ｏ".
    values: {
      text: `Sign in at ${chars(0x430)}pple.com or p${chars(0x430)}yp${chars(0x430)}l.com. Micr${chars(0x3bf)}soft and G${chars(0xff2f)}OGLE called.`,
    },
    note: 'A sentence where five letters are not what they seem',
    output: {
      count: 5,
      words: 4,
      scripts: 'Cyrillic, Greek, Full-width',
      parts: [
        { text: 'Sign in at ' },
        { text: 'а', mark: 'Cyrillic character U+0430, looks like the Latin "a"' },
        { text: 'pple.com or p' },
        { text: 'а', mark: 'Cyrillic character U+0430, looks like the Latin "a"' },
        { text: 'yp' },
        { text: 'а', mark: 'Cyrillic character U+0430, looks like the Latin "a"' },
        { text: 'l.com. Micr' },
        { text: 'ο', mark: 'Greek character U+03BF, looks like the Latin "o"' },
        { text: 'soft and G' },
        { text: 'Ｏ', mark: 'Full-width character U+FF2F, looks like the Latin "O"' },
        { text: 'OGLE called.' },
      ],
      text: 'Sign in at apple.com or paypal.com. Microsoft and GOOGLE called.',
    },
  },
  {
    // A word made of Cyrillic look-alikes only ("сосо"), in a text with no other Cyrillic.
    values: {
      text: `${chars(0x441, 0x43e, 0x441, 0x43e)} is not coco, and ${chars(0x1d400)} is not A.`,
    },
    output: {
      count: 5,
      words: 2,
      scripts: 'Cyrillic, Mathematical',
      parts: [
        { text: 'с', mark: 'Cyrillic character U+0441, looks like the Latin "c"' },
        { text: 'о', mark: 'Cyrillic character U+043E, looks like the Latin "o"' },
        { text: 'с', mark: 'Cyrillic character U+0441, looks like the Latin "c"' },
        { text: 'о', mark: 'Cyrillic character U+043E, looks like the Latin "o"' },
        { text: ' is not coco, and ' },
        { text: '𝐀', mark: 'Mathematical character U+1D400, looks like the Latin "A"' },
        { text: ' is not A.' },
      ],
      text: 'coco is not coco, and A is not A.',
    },
  },
  {
    // Real Russian ("привет, а сосо"): its look-alike letters are left alone.
    values: {
      text: `${chars(0x43f, 0x440, 0x438, 0x432, 0x435, 0x442)}, ${chars(0x430)} ${chars(0x441, 0x43e, 0x441, 0x43e)} and plain text, x${chars(0xb2)}`,
    },
    output: {
      count: 0,
      words: 0,
      scripts: 'Nothing found',
      parts: [{ text: 'привет, а сосо and plain text, x²' }],
      text: 'привет, а сосо and plain text, x²',
    },
  },
]
