// Schema.org structured data as JSON-LD, for the types search engines show
// rich results for.
import { listItems } from '#lib/text/lists.js'
import { readWebUrl } from '#lib/net/urls.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'JSON-LD'

const TYPES = [
  { value: 'article', label: 'Article' },
  { value: 'product', label: 'Product' },
  { value: 'faq', label: 'FAQ page' },
  { value: 'localBusiness', label: 'Local business' },
  { value: 'organization', label: 'Organization' },
  { value: 'person', label: 'Person' },
  { value: 'event', label: 'Event' },
  { value: 'breadcrumbs', label: 'Breadcrumbs' },
]

const DATE_HINT = '2026-12-08'
const text = (id, label, types, extra = {}) => ({
  id,
  type: 'text',
  label,
  default: '',
  show: (values) => types.includes(values.type),
  ...extra,
})
const ADDRESS = ['localBusiness', 'event']

export const fields = [
  { id: 'type', type: 'select', label: 'Type', data: TYPES, default: 'article', wide: true },
  text('headline', 'Headline', ['article'], { required: true, wide: true }),
  text('name', 'Name', ['product', 'localBusiness', 'organization', 'person', 'event'], {
    required: true,
    wide: true,
  }),
  {
    ...text('description', 'Description', [
      'article',
      'product',
      'localBusiness',
      'organization',
      'event',
    ]),
    type: 'textarea',
    rows: 2,
  },
  text(
    'url',
    'Page address',
    ['article', 'product', 'localBusiness', 'organization', 'person', 'event'],
    {
      placeholder: 'https://example.com/page',
    },
  ),
  text('image', 'Image address', ['article', 'product', 'localBusiness', 'person', 'event']),
  text('logo', 'Logo address', ['organization']),
  text('author', 'Author', ['article']),
  text('publisher', 'Publisher', ['article']),
  text('datePublished', 'Date published', ['article'], { placeholder: DATE_HINT }),
  text('dateModified', 'Date changed', ['article'], { placeholder: DATE_HINT }),
  text('brand', 'Brand', ['product']),
  text('sku', 'SKU', ['product']),
  text('price', 'Price', ['product'], { placeholder: '19.99' }),
  text('currency', 'Currency code', ['product'], { placeholder: 'USD' }),
  {
    id: 'availability',
    type: 'select',
    label: 'Availability',
    data: [
      { value: 'InStock', label: 'In stock' },
      { value: 'OutOfStock', label: 'Out of stock' },
      { value: 'PreOrder', label: 'Pre-order' },
    ],
    default: 'InStock',
    show: (values) => values.type === 'product',
  },
  text('jobTitle', 'Job title', ['person']),
  text('worksFor', 'Works for', ['person']),
  text('startDate', 'Starts', ['event'], { required: true, placeholder: '2026-12-08T19:00' }),
  text('endDate', 'Ends', ['event'], { placeholder: '2026-12-08T22:00' }),
  text('venue', 'Venue', ['event']),
  text('telephone', 'Phone', ['localBusiness', 'organization']),
  text('priceRange', 'Price range', ['localBusiness'], { placeholder: '$$' }),
  text('street', 'Street address', ADDRESS),
  text('city', 'City', ADDRESS),
  text('region', 'State or region', ADDRESS),
  text('postalCode', 'Postal code', ADDRESS),
  text('country', 'Country', ADDRESS, { placeholder: 'US' }),
  {
    ...text('sameAs', 'Profile links (one per line)', ['organization', 'person']),
    type: 'textarea',
    rows: 2,
  },
  {
    ...text('questions', 'Questions and answers', ['faq'], { required: true }),
    type: 'textarea',
    rows: 6,
    description:
      'A question on one line, its answer on the next lines, and an empty line before the next question.',
  },
  {
    ...text('trail', 'Pages, from the home page down (one per line)', ['breadcrumbs'], {
      required: true,
    }),
    type: 'textarea',
    rows: 4,
    description: 'Each line is a name, a | and the page address: Shoes | https://example.com/shoes',
  },
]

const link = (value, name) => (value.trim() ? readWebUrl(value, name).href : undefined)
const plain = (value) => value.trim() || undefined

function date(value, name) {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})?)?$/.test(trimmed)) {
    throw new ToolError(
      `${name} must be a date such as 2026-12-08, or with a time: 2026-12-08T19:00.`,
    )
  }
  return trimmed
}

function address(values) {
  const parts = {
    streetAddress: plain(values.street),
    addressLocality: plain(values.city),
    addressRegion: plain(values.region),
    postalCode: plain(values.postalCode),
    addressCountry: plain(values.country),
  }
  return Object.values(parts).some(Boolean) ? { '@type': 'PostalAddress', ...parts } : undefined
}

function offer(values) {
  const price = values.price.trim()
  if (!price) return undefined
  if (!/^\d+(\.\d+)?$/.test(price)) {
    throw new ToolError('The price is a number without a currency sign, such as 19.99.')
  }
  const currency = values.currency.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new ToolError('A price needs a three-letter currency code, such as USD or EUR.')
  }
  return {
    '@type': 'Offer',
    price,
    priceCurrency: currency,
    availability: `https://schema.org/${values.availability}`,
  }
}

function faq(values) {
  const blocks = values.questions.trim().split(/\n\s*\n/)
  return blocks.map((block) => {
    const [question, ...answer] = listItems(block)
    if (answer.length === 0) {
      throw new ToolError(
        `“${question}” has no answer. Put the answer on the line after its question.`,
      )
    }
    return {
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer.join(' ') },
    }
  })
}

function breadcrumbs(values) {
  return listItems(values.trail).map((line, i) => {
    const at = line.lastIndexOf('|')
    if (at === -1) {
      throw new ToolError(
        `“${line}” needs a name, a | and an address: Shoes | https://example.com/shoes`,
      )
    }
    return {
      '@type': 'ListItem',
      position: i + 1,
      name: line.slice(0, at).trim(),
      item: readWebUrl(line.slice(at + 1), `The address of “${line.slice(0, at).trim()}”`).href,
    }
  })
}

const named = (type, value) => (value.trim() ? { '@type': type, name: value.trim() } : undefined)
const links = (value) => {
  const list = listItems(value).map((line) => readWebUrl(line, `“${line}”`).href)
  return list.length > 0 ? list : undefined
}

const BUILDERS = {
  article: (v) => ({
    '@type': 'Article',
    headline: v.headline.trim(),
    description: plain(v.description),
    image: link(v.image, 'The image address'),
    author: named('Person', v.author),
    publisher: named('Organization', v.publisher),
    datePublished: date(v.datePublished, 'The date published'),
    dateModified: date(v.dateModified, 'The date changed'),
    mainEntityOfPage: link(v.url, 'The page address'),
  }),
  product: (v) => ({
    '@type': 'Product',
    name: v.name.trim(),
    description: plain(v.description),
    image: link(v.image, 'The image address'),
    url: link(v.url, 'The page address'),
    sku: plain(v.sku),
    brand: named('Brand', v.brand),
    offers: offer(v),
  }),
  faq: (v) => ({ '@type': 'FAQPage', mainEntity: faq(v) }),
  localBusiness: (v) => ({
    '@type': 'LocalBusiness',
    name: v.name.trim(),
    description: plain(v.description),
    image: link(v.image, 'The image address'),
    url: link(v.url, 'The page address'),
    telephone: plain(v.telephone),
    priceRange: plain(v.priceRange),
    address: address(v),
  }),
  organization: (v) => ({
    '@type': 'Organization',
    name: v.name.trim(),
    description: plain(v.description),
    url: link(v.url, 'The page address'),
    logo: link(v.logo, 'The logo address'),
    telephone: plain(v.telephone),
    sameAs: links(v.sameAs),
  }),
  person: (v) => ({
    '@type': 'Person',
    name: v.name.trim(),
    jobTitle: plain(v.jobTitle),
    worksFor: named('Organization', v.worksFor),
    image: link(v.image, 'The image address'),
    url: link(v.url, 'The page address'),
    sameAs: links(v.sameAs),
  }),
  event: (v) => ({
    '@type': 'Event',
    name: v.name.trim(),
    description: plain(v.description),
    image: link(v.image, 'The image address'),
    url: link(v.url, 'The page address'),
    startDate: date(v.startDate, 'The start'),
    endDate: date(v.endDate, 'The end'),
    location:
      plain(v.venue) || address(v)
        ? { '@type': 'Place', name: plain(v.venue), address: address(v) }
        : undefined,
  }),
  breadcrumbs: (v) => ({ '@type': 'BreadcrumbList', itemListElement: breadcrumbs(v) }),
}

/** The JSON-LD object for the chosen type; empty fields are left out. */
export function schema(values) {
  return { '@context': 'https://schema.org', ...BUILDERS[values.type](values) }
}

export function build(values) {
  // "<" is written as an escape, so the text cannot end the script element early.
  const json = JSON.stringify(schema(values), null, 2).replace(/</g, '\\u003c')
  return `<script type="application/ld+json">\n${json}\n</script>`
}

export const examples = [
  {
    values: {
      type: 'article',
      headline: 'How we bake our sourdough',
      author: 'Ana Horvat',
      publisher: 'Blue Bottle Bakery',
      datePublished: '2026-12-08',
      url: 'https://example.com/blog/sourdough',
    },
    output: `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "How we bake our sourdough",
  "author": {
    "@type": "Person",
    "name": "Ana Horvat"
  },
  "publisher": {
    "@type": "Organization",
    "name": "Blue Bottle Bakery"
  },
  "datePublished": "2026-12-08",
  "mainEntityOfPage": "https://example.com/blog/sourdough"
}
</script>`,
  },
  {
    values: {
      type: 'faq',
      questions: 'Do you ship abroad?\nYes, to the EU.\nIt takes a week.\n\nIs 1 < 2?\nYes.',
    },
    output: `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "Do you ship abroad?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes, to the EU. It takes a week."
      }
    },
    {
      "@type": "Question",
      "name": "Is 1 \\u003c 2?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes."
      }
    }
  ]
}
</script>`,
  },
]

export const invalid = [
  { values: { type: 'article', headline: 'x', datePublished: 'last week' } },
  { values: { type: 'article', headline: 'x', image: 'cover.png' } },
  { values: { type: 'product', name: 'x', price: '$5', currency: 'USD' } },
  { values: { type: 'product', name: 'x', price: '5', currency: 'dollars' } },
  { values: { type: 'faq', questions: 'A question without an answer?' } },
  { values: { type: 'breadcrumbs', trail: 'Home' } },
  { values: { type: 'breadcrumbs', trail: 'Home | /' } },
]
