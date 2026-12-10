// How a page looks as a Google search result on a desktop screen.
import { readWebUrl } from '#lib/net/urls.js'
import { formatNumber } from '#toolkit/format.js'

// The room a result has: the title in one line of 20 px text, the description
// in two lines of 14 px text.
const TITLE = { size: 20, limit: 600 }
const DESCRIPTION = { size: 14, limit: 920 }

// The width of each character of Arial, in thousandths of the font size.
const WIDTHS = Object.entries({
  191: "'",
  222: 'ijl',
  260: '|',
  278: ' !,./:;I[\\]ft',
  333: '()-`r',
  334: '{}',
  355: '"',
  389: '*',
  469: '^',
  500: 'Jckszvxy',
  556: '#$?_0123456789Labdeghnopqu',
  584: '+<=>~',
  611: 'FTZ',
  667: '&ABEKPSVXY',
  722: 'CDHNRUw',
  778: 'GOQ',
  833: 'Mm',
  889: '%',
  944: 'W',
  1015: '@',
}).flatMap(([width, chars]) => [...chars].map((char) => [char, Number(width)]))
const WIDTH_OF = new Map(WIDTHS)

/** About how wide a text is in Arial of a font size, in pixels. */
export function textWidth(text, size) {
  let total = 0
  // Chinese, Japanese and Korean characters and emoji are as wide as they are tall.
  for (const char of text)
    total += WIDTH_OF.get(char) ?? (char.codePointAt(0) >= 0x2e80 ? 1000 : 556)
  return (total * size) / 1000
}

/** The text as it fits in the room it has: cut at a word, with " ..." after it. */
function fit(text, { size, limit }) {
  const clean = text.trim().replace(/\s+/g, ' ')
  const width = textWidth(clean, size)
  if (width <= limit) return { shown: clean, width, cut: false }
  const room = limit - textWidth(' ...', size)
  let shown = ''
  for (const word of clean.split(' ')) {
    const next = shown === '' ? word : `${shown} ${word}`
    if (textWidth(next, size) > room) break
    shown = next
  }
  // A long word, or writing without spaces between words, is cut inside the word.
  if (textWidth(shown, size) < room / 2) {
    shown = ''
    for (const char of clean) {
      if (textWidth(shown + char, size) > room) break
      shown += char
    }
  }
  return { shown: `${shown} ...`, width, cut: true }
}

const measure = (text, width, limit) =>
  `${formatNumber([...text].length)} characters, about ${formatNumber(width, 0)} of ${limit} pixels`

export const fields = [
  {
    id: 'title',
    type: 'text',
    label: 'Page title',
    default: '',
    required: true,
    wide: true,
    placeholder: 'Handmade Leather Bags and Wallets | Example Shop',
  },
  {
    id: 'url',
    type: 'text',
    label: 'Page address',
    default: '',
    required: true,
    wide: true,
    placeholder: 'https://example.com/bags/leather',
  },
  {
    id: 'description',
    type: 'textarea',
    label: 'Meta description',
    default: '',
    rows: 3,
  },
]

export const outputs = [
  { id: 'titleFit', label: 'Title', wide: true },
  { id: 'descriptionFit', label: 'Description', wide: true },
]

export function build({ title, url, description }) {
  const address = readWebUrl(url, 'The page address', { addScheme: true })
  const heading = fit(title, TITLE)
  const text = fit(description, DESCRIPTION)
  const path = address.pathname
    .split('/')
    .filter(Boolean)
    .map((part) => {
      try {
        return decodeURIComponent(part)
      } catch {
        return part
      }
    })
  let titleFit = `Fits: ${measure(heading.shown, heading.width, TITLE.limit)}.`
  if (heading.cut) {
    titleFit = `Too long: ${measure(title.trim(), heading.width, TITLE.limit)}. Google would cut it as shown.`
  } else if (heading.width < TITLE.limit / 2) {
    titleFit += ' There is room for more words.'
  }
  let descriptionFit = `Fits: ${measure(text.shown, text.width, DESCRIPTION.limit)}.`
  if (text.shown === '') {
    descriptionFit = 'Empty: Google will pick a piece of text from the page itself.'
  } else if (text.cut) {
    descriptionFit = `Too long: ${measure(description.trim(), text.width, DESCRIPTION.limit)}. Google would cut it as shown.`
  } else if (text.width < DESCRIPTION.limit / 2) {
    descriptionFit += ' There is room for another sentence.'
  }
  return {
    title: heading.shown,
    site: address.hostname.replace(/^www\./, ''),
    // Google shows the address as a trail of its parts.
    trail: [`${address.protocol}//${address.host}`, ...path].join(' › '),
    description: text.shown,
    titleFit,
    descriptionFit,
  }
}

const LONG =
  'Our leather bags are cut and sewn by hand in a small workshop, from full-grain hides tanned with bark. Every bag is made to order, takes about two weeks, and comes with free repairs for as long as you own it.'

export const examples = [
  {
    values: {
      title: 'Handmade Leather Bags and Wallets | Example Shop',
      url: 'https://www.example.com/bags/leather',
      description:
        'Bags and wallets cut and sewn by hand from full-grain leather. Made to order in two weeks, with free repairs for life.',
    },
    output: {
      title: 'Handmade Leather Bags and Wallets | Example Shop',
      site: 'example.com',
      trail: 'https://www.example.com › bags › leather',
      description:
        'Bags and wallets cut and sewn by hand from full-grain leather. Made to order in two weeks, with free repairs for life.',
      titleFit: 'Fits: 48 characters, about 479 of 600 pixels.',
      descriptionFit: 'Fits: 118 characters, about 714 of 920 pixels.',
    },
  },
  {
    values: {
      title: 'The Complete Guide to Choosing, Caring For and Repairing Handmade Leather Bags',
      url: 'example.com/guides/leather%20care/?ref=home',
      description: LONG,
    },
    output: {
      title: 'The Complete Guide to Choosing, Caring For and Repairing ...',
      site: 'example.com',
      trail: 'https://example.com › guides › leather care',
      description:
        'Our leather bags are cut and sewn by hand in a small workshop, from full-grain hides tanned with bark. Every bag is made to order, takes about ...',
      titleFit: 'Too long: 78 characters, about 760 of 600 pixels. Google would cut it as shown.',
      descriptionFit:
        'Too long: 208 characters, about 1,296 of 920 pixels. Google would cut it as shown.',
    },
  },
  {
    values: { title: 'Bags', url: 'https://example.com', description: 'Leather bags.' },
    output: {
      title: 'Bags',
      site: 'example.com',
      trail: 'https://example.com',
      description: 'Leather bags.',
      titleFit: 'Fits: 4 characters, about 46 of 600 pixels. There is room for more words.',
      descriptionFit:
        'Fits: 13 characters, about 86 of 920 pixels. There is room for another sentence.',
    },
  },
  {
    values: {
      title:
        '  Pneumonoultramicroscopicsilicovolcanoconiosis-and-other-very-long-words-that-do-not-break-anywhere  ',
      url: 'https://example.com/a%zz/b',
    },
    output: {
      title: 'Pneumonoultramicroscopicsilicovolcanoconiosis-and-other-very-l ...',
      site: 'example.com',
      trail: 'https://example.com › a%zz › b',
      description: '',
      titleFit: 'Too long: 98 characters, about 921 of 600 pixels. Google would cut it as shown.',
      descriptionFit: 'Empty: Google will pick a piece of text from the page itself.',
    },
  },
  {
    values: {
      title: '東京の手作り革バッグ専門店 👜 職人が一つずつ仕立てる本革のかばんと財布のお店です',
      url: 'https://example.jp/',
    },
    output: {
      title: '東京の手作り革バッグ専門店 👜 職人が一つずつ仕立てる本革の ...',
      site: 'example.jp',
      trail: 'https://example.jp',
      description: '',
      titleFit: 'Too long: 41 characters, about 791 of 600 pixels. Google would cut it as shown.',
      descriptionFit: 'Empty: Google will pick a piece of text from the page itself.',
    },
  },
]

export const invalid = [
  { values: { title: 'Bags', url: 'not an address' } },
  { values: { title: 'Bags', url: 'ftp://example.com/file' } },
]
