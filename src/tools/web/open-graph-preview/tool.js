// The card a shared link gets, read from the page's Open Graph and Twitter tags.
import { decodeEntities } from '#lib/text/html-entities.js'
import { formatSize } from '#toolkit/format.js'
import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  {
    id: 'html',
    type: 'textarea',
    label: 'HTML of the page, or only its <head>',
    default: '',
    required: true,
    rows: 10,
    placeholder:
      '<meta property="og:title" content="…">\n<meta property="og:image" content="https://…">',
  },
]

/** The attributes of one tag, with names in lower case. */
function attributes(text) {
  const found = {}
  for (const [, name, double, single, bare] of text.matchAll(
    /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g,
  )) {
    found[name.toLowerCase()] ??= decodeEntities(double ?? single ?? bare ?? '').trim()
  }
  return found
}

/** Every tag that says something about the page, as [name, content], in order. */
function readTags(html) {
  const tags = []
  // Comments and scripts may hold text that looks like tags.
  const clean = html.replace(/<!--[^]*?-->|<script\b[^]*?<\/script\s*>/gi, '')
  for (const [, tag, inside, text] of clean.matchAll(
    /<(meta|link|title)\b([^>]*)>(?:([^<]*)<\/title\s*>)?/gi,
  )) {
    const given = attributes(inside)
    if (tag.toLowerCase() === 'title') {
      if (text !== undefined)
        tags.push(['<title>', decodeEntities(text).trim().replace(/\s+/g, ' ')])
    } else if (tag.toLowerCase() === 'link') {
      if (given.rel?.toLowerCase() === 'canonical' && given.href)
        tags.push(['canonical', given.href])
    } else {
      // Open Graph tags use "property"; Twitter tags and the description use "name".
      const name = (given.property ?? given.name ?? '').toLowerCase()
      if (/^(og:|twitter:|article:|fb:)|^description$/.test(name) && 'content' in given) {
        tags.push([name, given.content])
      }
    }
  }
  return tags
}

const isWeb = (address) => /^https?:\/\/[^\s/]+/i.test(address)

function hostOf(address) {
  try {
    return new URL(address).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

export function build({ html }) {
  const tags = readTags(html)
  if (tags.length === 0) {
    throw new ToolError(
      'No title, description, Open Graph or Twitter tags found. Paste the HTML of the page: its <head> part holds them.',
    )
  }
  // The first tag of a name counts, as it does for the sites that read them.
  const first = (name) => tags.find(([tag, content]) => tag === name && content !== '')?.[1] ?? null
  const title = first('og:title') ?? first('twitter:title') ?? first('<title>')
  const description =
    first('og:description') ?? first('twitter:description') ?? first('description')
  const image = first('og:image') ?? first('og:image:secure_url') ?? first('og:image:url')
  // An address that is not a full one says nothing about the site.
  const address = [first('og:url'), first('canonical')].find((value) => value && isWeb(value))
  const card = first('twitter:card')
  const xImage = first('twitter:image') ?? first('twitter:image:src') ?? image

  const problems = []
  if (!first('og:title')) {
    problems.push(
      title
        ? 'og:title is missing. Sites fall back to another title of the page, which may carry the site name or be cut differently.'
        : 'The page has no title of any kind: the card shows a bare address.',
    )
  }
  if (!first('og:description') && description) {
    problems.push(
      'og:description is missing. Most sites fall back to the meta description; some show none.',
    )
  }
  if (!description) problems.push('There is no description: the card has a title only.')
  if (!image) problems.push('og:image is missing: the link is shared without a picture.')
  for (const [name, value] of [
    ['og:image', image],
    ['twitter:image', first('twitter:image')],
  ]) {
    if (value && !isWeb(value)) {
      problems.push(
        `${name} must be a full address that starts with https://. “${value}” is not, so sites cannot load it.`,
      )
    } else if (value && /^http:/i.test(value)) {
      problems.push(
        `${name} is an http address. Several sites only show pictures served over https.`,
      )
    }
  }
  if (!first('og:url')) {
    problems.push('og:url is missing. It tells sites which address to count likes and shares for.')
  } else if (!isWeb(first('og:url'))) {
    problems.push('og:url must be a full address that starts with https://.')
  }
  if (!card) {
    problems.push(
      'twitter:card is missing: X shows a small card. For the large picture, set it to summary_large_image.',
    )
  } else if (!['summary', 'summary_large_image', 'app', 'player'].includes(card)) {
    problems.push(
      `twitter:card is “${card}”, which X does not know. Use summary or summary_large_image.`,
    )
  }
  if (title && [...title].length > 70) {
    problems.push(
      `The title has ${[...title].length} characters; cards cut titles after about 60 to 70.`,
    )
  }
  if (description && [...description].length > 200) {
    problems.push(
      `The description has ${[...description].length} characters; cards show about 100 to 200 of them.`,
    )
  }

  const site = first('og:site_name') ?? (address ? hostOf(address) : null)
  return {
    card: { title, description, image, site },
    x: {
      large: card === 'summary_large_image',
      title: first('twitter:title') ?? title,
      description: first('twitter:description') ?? description,
      image: xImage,
      site: (address ? hostOf(address) : null) ?? site,
    },
    tags,
    problems,
  }
}

// What the large card of most sites shows: 1.91 wide for 1 high.
const CARD_RATIO = 1.91
const MEGABYTE = 1024 * 1024
const SHOWN_EVERYWHERE = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

/**
 * What to fix about the picture of a card, as sentences: `width` and `height`
 * in pixels, the size of the file in `bytes` and its MIME `type`. An empty
 * list means the picture is fine.
 */
export function pictureAdvice({ width, height, bytes, type }) {
  const advice = []
  const size = `${width} × ${height} pixels`
  if (!SHOWN_EVERYWHERE.includes(type)) {
    advice.push(
      type === 'image/svg+xml'
        ? 'This is an SVG picture. Facebook, LinkedIn and X show none: use PNG or JPEG.'
        : `Not every site shows a picture of the type ${type}. JPEG and PNG are shown everywhere.`,
    )
  }
  if (bytes > 5 * MEGABYTE) {
    advice.push(
      `The file is ${formatSize(bytes)}. X shows no picture over 5 MB, and Facebook none over 8 MB.`,
    )
  }
  if (width < 200 || height < 200) {
    advice.push(`At ${size} the picture is below 200 × 200, the least Facebook accepts.`)
  } else if (width < 600 || height < 315) {
    advice.push(
      `At ${size} the picture is below 600 × 315, so Facebook shows it as a small square beside the text.`,
    )
  } else if (width < 1200 || height < 600) {
    // 1200 × 600, the shape X asks for, is as good as 1200 × 630.
    advice.push(
      `At ${size} the picture is below the 1200 × 630 that sites ask for, and may look soft on sharp screens.`,
    )
  }
  const ratio = width / height
  // A few percent either way is not seen.
  if (ratio < CARD_RATIO * 0.95) {
    const cut = Math.round((1 - ratio / CARD_RATIO) * 100)
    advice.push(
      `The large card is 1.91 wide for 1 high. This picture is taller than that, so about ${cut}% of its height is cut off, half at the top and half at the bottom.`,
    )
  } else if (ratio > CARD_RATIO * 1.05) {
    const cut = Math.round((1 - CARD_RATIO / ratio) * 100)
    advice.push(
      `The large card is 1.91 wide for 1 high. This picture is wider than that, so about ${cut}% of its width is cut off, half at each side.`,
    )
  }
  return advice
}

const HEAD = `<head>
  <title>Leather Bags | Example Shop</title>
  <meta name="description" content="Bags cut and sewn by hand.">
  <link rel="canonical" href="https://www.example.com/bags">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Example Shop">
  <meta property="og:title" content="Handmade Leather Bags &amp; Wallets">
  <meta property="og:description" content="Cut and sewn by hand from full-grain leather, made to order in two weeks.">
  <meta property="og:url" content="https://www.example.com/bags">
  <meta property="og:image" content="https://www.example.com/img/bags-1200x630.jpg">
  <meta name="twitter:card" content="summary_large_image">
</head>`

export const examples = [
  {
    values: { html: HEAD },
    output: {
      card: {
        title: 'Handmade Leather Bags & Wallets',
        description: 'Cut and sewn by hand from full-grain leather, made to order in two weeks.',
        image: 'https://www.example.com/img/bags-1200x630.jpg',
        site: 'Example Shop',
      },
      x: {
        large: true,
        title: 'Handmade Leather Bags & Wallets',
        description: 'Cut and sewn by hand from full-grain leather, made to order in two weeks.',
        image: 'https://www.example.com/img/bags-1200x630.jpg',
        site: 'example.com',
      },
      tags: [
        ['<title>', 'Leather Bags | Example Shop'],
        ['description', 'Bags cut and sewn by hand.'],
        ['canonical', 'https://www.example.com/bags'],
        ['og:type', 'website'],
        ['og:site_name', 'Example Shop'],
        ['og:title', 'Handmade Leather Bags & Wallets'],
        [
          'og:description',
          'Cut and sewn by hand from full-grain leather, made to order in two weeks.',
        ],
        ['og:url', 'https://www.example.com/bags'],
        ['og:image', 'https://www.example.com/img/bags-1200x630.jpg'],
        ['twitter:card', 'summary_large_image'],
      ],
      problems: [],
    },
  },
  {
    values: {
      html: '<title>\n  Bags &amp; more\n</title><meta name=description content=\'Leather bags\'><meta property="og:image" content="/img/bag.jpg"><meta name="twitter:image" content="http://example.com/bag.jpg"><meta name="twitter:card" content="big">',
    },
    output: {
      card: {
        title: 'Bags & more',
        description: 'Leather bags',
        image: '/img/bag.jpg',
        site: null,
      },
      x: {
        large: false,
        title: 'Bags & more',
        description: 'Leather bags',
        image: 'http://example.com/bag.jpg',
        site: null,
      },
      tags: [
        ['<title>', 'Bags & more'],
        ['description', 'Leather bags'],
        ['og:image', '/img/bag.jpg'],
        ['twitter:image', 'http://example.com/bag.jpg'],
        ['twitter:card', 'big'],
      ],
      problems: [
        'og:title is missing. Sites fall back to another title of the page, which may carry the site name or be cut differently.',
        'og:description is missing. Most sites fall back to the meta description; some show none.',
        'og:image must be a full address that starts with https://. “/img/bag.jpg” is not, so sites cannot load it.',
        'twitter:image is an http address. Several sites only show pictures served over https.',
        'og:url is missing. It tells sites which address to count likes and shares for.',
        'twitter:card is “big”, which X does not know. Use summary or summary_large_image.',
      ],
    },
  },
  {
    values: {
      html: '<!-- <meta property="og:title" content="Old"> --><script>var a = \'<meta property="og:title" content="No">\'</script><META PROPERTY="OG:TITLE" CONTENT="First"><meta property="og:title" content="Second"><meta property="og:url" content="example.com/page"><meta property="og:image" content=""><meta property="og:image:secure_url" content="https://cdn.example.com/a.png"><meta name="twitter:title" content="On X"><meta name="twitter:description" content="For X"><meta name="twitter:card" content="summary"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="a.css"><meta property="og:locale">',
    },
    output: {
      card: {
        title: 'First',
        description: 'For X',
        image: 'https://cdn.example.com/a.png',
        site: null,
      },
      x: {
        large: false,
        title: 'On X',
        description: 'For X',
        image: 'https://cdn.example.com/a.png',
        site: null,
      },
      tags: [
        ['og:title', 'First'],
        ['og:title', 'Second'],
        ['og:url', 'example.com/page'],
        ['og:image', ''],
        ['og:image:secure_url', 'https://cdn.example.com/a.png'],
        ['twitter:title', 'On X'],
        ['twitter:description', 'For X'],
        ['twitter:card', 'summary'],
      ],
      problems: [
        'og:description is missing. Most sites fall back to the meta description; some show none.',
        'og:url must be a full address that starts with https://.',
      ],
    },
  },
  {
    values: {
      html: `<meta name="twitter:title" content="${'A very long title '.repeat(5)}"><meta name="twitter:description" content="${'Words and more words. '.repeat(12)}"><link rel="canonical" href="not a url"><title>`,
    },
    output: {
      card: {
        title:
          'A very long title A very long title A very long title A very long title A very long title',
        description:
          'Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words.',
        image: null,
        site: null,
      },
      x: {
        large: false,
        title:
          'A very long title A very long title A very long title A very long title A very long title',
        description:
          'Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words.',
        image: null,
        site: null,
      },
      tags: [
        [
          'twitter:title',
          'A very long title A very long title A very long title A very long title A very long title',
        ],
        [
          'twitter:description',
          'Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words. Words and more words.',
        ],
        ['canonical', 'not a url'],
      ],
      problems: [
        'og:title is missing. Sites fall back to another title of the page, which may carry the site name or be cut differently.',
        'og:description is missing. Most sites fall back to the meta description; some show none.',
        'og:image is missing: the link is shared without a picture.',
        'og:url is missing. It tells sites which address to count likes and shares for.',
        'twitter:card is missing: X shows a small card. For the large picture, set it to summary_large_image.',
        'The title has 89 characters; cards cut titles after about 60 to 70.',
        'The description has 263 characters; cards show about 100 to 200 of them.',
      ],
    },
  },
  {
    values: {
      html: '<link rel=canonical href="https://example.org/a"><meta property="og:url" content="ftp://x">',
    },
    includes: { card: { title: null, description: null, image: null, site: 'example.org' } },
  },
]

export const invalid = [
  { values: { html: '<p>Just a paragraph</p>' } },
  {
    values: {
      html: '<meta name="viewport" content="width=device-width"><link rel="icon" href="/a.ico">',
    },
  },
  { values: { html: 'og:title = Bags' } },
]
