// Reference-list entries in APA (7th edition), MLA (9th) and Chicago
// (bibliography) style, for a book, a journal article or a web page.
//
// A citation is a list of runs, { text, italic? }, because titles are set in
// italics and plain text cannot carry that.
import { listItems } from './lists.js'
import { escapeHtml } from '#lib/markup/escape.js'
import { ToolError } from '#toolkit/tool-error.js'

const forSource =
  (...sources) =>
  (values) =>
    sources.includes(values.source)

export const CITATION_FIELDS = [
  {
    id: 'source',
    type: 'segmented',
    label: 'Source',
    data: [
      { value: 'book', label: 'Book' },
      { value: 'journal', label: 'Journal article' },
      { value: 'website', label: 'Web page' },
    ],
    default: 'book',
    wide: true,
  },
  {
    id: 'authors',
    type: 'textarea',
    label: 'Authors (one per line)',
    default: '',
    rows: 2,
    placeholder: 'Jane Austen',
    description:
      'Write a person as “Jane Austen” or “Austen, Jane”, and an organization in quotes: "World Health Organization".',
  },
  { id: 'title', type: 'text', label: 'Title', default: '', required: true, wide: true },
  { id: 'journal', type: 'text', label: 'Journal', default: '', show: forSource('journal') },
  { id: 'site', type: 'text', label: 'Website name', default: '', show: forSource('website') },
  { id: 'publisher', type: 'text', label: 'Publisher', default: '', show: forSource('book') },
  {
    id: 'edition',
    type: 'text',
    label: 'Edition (if not the first)',
    default: '',
    placeholder: '2nd',
    show: forSource('book'),
  },
  {
    id: 'date',
    type: 'text',
    label: 'Date published',
    default: '',
    placeholder: '2026 or 2026-12-08',
  },
  { id: 'volume', type: 'text', label: 'Volume', default: '', show: forSource('journal') },
  { id: 'issue', type: 'text', label: 'Issue', default: '', show: forSource('journal') },
  {
    id: 'pages',
    type: 'text',
    label: 'Pages',
    default: '',
    placeholder: '45-67',
    show: forSource('journal'),
  },
  {
    id: 'url',
    type: 'text',
    label: 'Web address or DOI',
    default: '',
    placeholder: 'https://example.com/page or 10.1000/182',
  },
  {
    id: 'accessed',
    type: 'text',
    label: 'Date you read it',
    default: '',
    placeholder: '2026-12-08',
    show: forSource('website'),
  },
]

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
// MLA shortens every month longer than four letters.
const MLA_MONTHS = [
  'Jan.',
  'Feb.',
  'Mar.',
  'Apr.',
  'May',
  'June',
  'July',
  'Aug.',
  'Sept.',
  'Oct.',
  'Nov.',
  'Dec.',
]

/** Reads "2026", "2026-12" or "2026-12-08" into { year, month?, day? }; null when empty. */
export function readDate(text, name) {
  const trimmed = text.trim()
  if (!trimmed) return null
  const match = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/.exec(trimmed)
  const [year, month, day] = (match ?? []).slice(1).map((part) => part && Number(part))
  const valid =
    match &&
    (month === undefined || (month >= 1 && month <= 12)) &&
    (day === undefined || (day >= 1 && day <= new Date(Date.UTC(year, month, 0)).getUTCDate()))
  if (!valid) {
    throw new ToolError(`${name} must be a year (2026), a month (2026-12) or a day (2026-12-08).`)
  }
  return { year, month, day }
}

/**
 * Reads one author per line. A person is { first, last }, from "First Last"
 * or "Last, First"; an organization, written in quotes, is { name }.
 */
export function readAuthors(text) {
  return listItems(text).map((line) => {
    const quoted = /^["“](.+)["”]$/.exec(line)
    if (quoted) return { name: quoted[1].trim() }
    if (line.includes(',')) {
      const [last, ...first] = line.split(',')
      return { first: first.join(',').trim(), last: last.trim() }
    }
    const words = line.split(/\s+/)
    // One word is a name that stands alone (Plato, Madonna).
    if (words.length === 1) return { name: line }
    return { first: words.slice(0, -1).join(' '), last: words.at(-1) }
  })
}

/** "Jane Quincy" → "J. Q."; "Jean-Paul" → "J.-P." */
const initials = (first) =>
  first
    .split(/\s+/)
    .filter(Boolean)
    .map((name) =>
      name
        .split('-')
        .map((part) => `${part[0].toUpperCase()}.`)
        .join('-'),
    )
    .join(' ')

const inverted = (author) => author.name ?? [author.last, author.first].filter(Boolean).join(', ')
const natural = (author) => author.name ?? [author.first, author.last].filter(Boolean).join(' ')

/** "A", "A and B", "A, B, and C" */
function series(names, and = 'and') {
  if (names.length <= 2) return names.join(` ${and} `)
  return `${names.slice(0, -1).join(', ')}, ${and} ${names.at(-1)}`
}

/** Adds a full stop, unless the text already ends a sentence. */
const stop = (text) => (/[.?!]$/.test(text) ? text : `${text}.`)
const enDash = (pages) => pages.trim().replace(/\s*-+\s*/g, '–')

/** A DOI as a link; a web address as it is. */
function link(text) {
  const trimmed = text.trim()
  const doi = /^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/\S+)$/i.exec(trimmed)
  return doi ? `https://doi.org/${doi[1]}` : trimmed
}

function read(values) {
  return {
    // Every field of the form is text.
    ...Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()])),
    authors: readAuthors(values.authors),
    date: readDate(values.date, 'The date published'),
    accessed: readDate(values.accessed, 'The date you read it'),
    pages: enDash(values.pages),
    url: link(values.url),
  }
}

const plain = (text) => ({ text })
const italic = (text) => ({ text, italic: true })
/** " Text." after what came before, or nothing when there is no text. */
const sentence = (text) => (text ? plain(` ${stop(text)}`) : null)
const list = (parts) => parts.filter(Boolean).join(', ')
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)
/** An italic title with its full stop, which is not italic. */
const work = (title) => [italic(title), plain(stop(title).slice(title.length))]

/** Joins the parts that are present, merging neighbours of the same kind. */
function runs(parts) {
  const result = []
  for (const part of parts.flat(Infinity).filter((one) => one && one.text)) {
    const last = result.at(-1)
    if (last && Boolean(last.italic) === Boolean(part.italic)) last.text += part.text
    else result.push({ ...part })
  }
  return result
}

// --- APA 7 ---------------------------------------------------------------

function apaAuthors(authors) {
  const names = authors.map(
    (author) =>
      author.name ?? (author.first ? `${author.last}, ${initials(author.first)}` : author.last),
  )
  // Up to 20 authors are all named; from 21, the first 19, an ellipsis and the last.
  if (names.length > 20) return `${names.slice(0, 19).join(', ')}, … ${names.at(-1)}`
  if (names.length === 2) return names.join(', & ')
  return series(names, '&')
}

function apaDate(date, full) {
  if (!date) return '(n.d.).'
  const day =
    full && date.month ? `, ${MONTHS[date.month - 1]}${date.day ? ` ${date.day}` : ''}` : ''
  return `(${date.year}${day}).`
}

export function apa(values) {
  const s = read(values)
  const when = apaDate(s.date, s.source === 'website')
  // The title of a whole work is italic; an article's is not.
  const title =
    s.source === 'journal'
      ? plain(stop(s.title))
      : s.edition
        ? [italic(s.title), plain(` (${s.edition} ed.).`)]
        : work(s.title)
  // Without an author, the title takes the author's place.
  const lead =
    s.authors.length > 0
      ? [plain(`${stop(apaAuthors(s.authors))} ${when} `), title]
      : [title, plain(` ${when}`)]
  const details = {
    book: () => sentence(s.publisher),
    journal: () =>
      s.journal && [
        plain(' '),
        // The volume number is italic with the journal's name; the issue is not.
        italic(s.journal + (s.volume ? `, ${s.volume}` : '')),
        plain(`${s.issue ? `(${s.issue})` : ''}${s.pages ? `, ${s.pages}` : ''}.`),
      ],
    website: () => sentence(s.site),
  }
  // APA puts no full stop after a web address.
  return runs([lead, details[s.source](), s.url && plain(` ${s.url}`)])
}

// --- MLA 9 ---------------------------------------------------------------

function mlaAuthors(authors) {
  const [first, second] = authors
  if (authors.length === 1) return inverted(first)
  if (authors.length === 2) return `${inverted(first)}, and ${natural(second)}`
  return `${inverted(first)}, et al`
}

const mlaDate = (date) =>
  [date.day, date.month && MLA_MONTHS[date.month - 1], date.year].filter(Boolean).join(' ')

/** “Title.” with the full stop inside the quotation marks. */
const quoted = (title) => `“${stop(title)}”`

/** An italic container (a journal, a website) and what is listed after it. */
function container(name, rest) {
  if (!name) return sentence(capital(rest))
  return [plain(' '), italic(name), plain(rest ? `, ${stop(rest)}` : '.')]
}

export function mla(values) {
  const s = read(values)
  const year = s.date ? String(s.date.year) : ''
  const details = {
    book: () => [
      work(s.title),
      sentence(list([s.edition && `${s.edition} ed.`, s.publisher, year])),
    ],
    journal: () => [
      plain(quoted(s.title)),
      container(
        s.journal,
        list([
          s.volume && `vol. ${s.volume}`,
          s.issue && `no. ${s.issue}`,
          year,
          s.pages && `${s.pages.includes('–') ? 'pp.' : 'p.'} ${s.pages}`,
        ]),
      ),
    ],
    website: () => [
      plain(quoted(s.title)),
      container(s.site, list([s.date && mlaDate(s.date), s.url])),
    ],
  }
  return runs([
    s.authors.length > 0 && plain(`${stop(mlaAuthors(s.authors))} `),
    details[s.source](),
    s.source !== 'website' && sentence(s.url),
    s.accessed && plain(` Accessed ${mlaDate(s.accessed)}.`),
  ])
}

// --- Chicago (notes and bibliography) --------------------------------------

function chicagoAuthors(authors) {
  const [first, ...others] = authors
  // Up to ten authors are all named; beyond that, the first seven and "et al."
  if (authors.length > 10) {
    return `${[inverted(first), ...others.slice(0, 6).map(natural)].join(', ')}, et al`
  }
  // "Strunk, William, and E. B. White": the inverted name ends with a comma.
  if (authors.length === 2 && !first.name) return `${inverted(first)}, and ${natural(others[0])}`
  return series([inverted(first), ...others.map(natural)])
}

const chicagoDate = (date) =>
  date.month
    ? `${MONTHS[date.month - 1]}${date.day ? ` ${date.day},` : ''} ${date.year}`
    : String(date.year)

export function chicago(values) {
  const s = read(values)
  const year = s.date ? String(s.date.year) : ''
  const details = {
    book: () => [
      work(s.title),
      s.edition && plain(` ${s.edition} ed.`),
      sentence(list([s.publisher, year])),
    ],
    journal: () => {
      const numbers = list([s.volume, s.issue && `no. ${s.issue}`])
      const rest = `${numbers}${year ? ` (${year})` : ''}${s.pages ? `: ${s.pages}` : ''}`.trim()
      return [
        plain(quoted(s.title)),
        s.journal
          ? [plain(' '), italic(s.journal), plain(rest ? ` ${stop(rest)}` : '.')]
          : sentence(capital(rest)),
      ]
    },
    website: () => [
      plain(quoted(s.title)),
      sentence(s.site),
      // A page without a date of its own is cited with the day it was read.
      s.date
        ? sentence(chicagoDate(s.date))
        : s.accessed && sentence(`Accessed ${chicagoDate(s.accessed)}`),
    ],
  }
  return runs([
    s.authors.length > 0 && plain(`${stop(chicagoAuthors(s.authors))} `),
    details[s.source](),
    sentence(s.url),
  ])
}

/** The citation as plain text and as HTML with <i> around the italic parts. */
export function citation(style, values) {
  const parts = style(values)
  return {
    runs: parts,
    text: parts.map((run) => run.text).join(''),
    html: parts
      .map((run) => (run.italic ? `<i>${escapeHtml(run.text)}</i>` : escapeHtml(run.text)))
      .join(''),
  }
}
