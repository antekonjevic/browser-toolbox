// Open Graph and Twitter Card tags: how a link looks when it is shared.
import { escapeHtml } from '#lib/markup/escape.js'
import { readWebUrl } from '#lib/net/urls.js'

export const outputLabel = 'HTML'

export const fields = [
  { id: 'title', type: 'text', label: 'Title', default: '', required: true, wide: true },
  { id: 'description', type: 'textarea', label: 'Description', default: '', rows: 2 },
  {
    id: 'url',
    type: 'text',
    label: 'Page address',
    default: '',
    placeholder: 'https://example.com/page',
  },
  { id: 'siteName', type: 'text', label: 'Site name', default: '' },
  {
    id: 'image',
    type: 'text',
    label: 'Image address',
    default: '',
    placeholder: 'https://example.com/cover.png',
  },
  { id: 'imageAlt', type: 'text', label: 'Image description', default: '' },
  {
    id: 'type',
    type: 'select',
    label: 'Type',
    data: ['website', 'article', 'product', 'profile', 'book', 'video.other', 'music.song'].map(
      (type) => ({ value: type, label: type }),
    ),
    default: 'website',
  },
  {
    id: 'card',
    type: 'select',
    label: 'Twitter / X card',
    data: [
      { value: 'summary_large_image', label: 'Large image' },
      { value: 'summary', label: 'Small image' },
      { value: 'none', label: 'No Twitter tags' },
    ],
    default: 'summary_large_image',
  },
  {
    id: 'twitterSite',
    type: 'text',
    label: 'Twitter / X account',
    default: '',
    placeholder: '@example',
  },
]

const oneLine = (text) => text.trim().replace(/\s+/g, ' ')
const og = (property, content) =>
  content && `<meta property="og:${property}" content="${escapeHtml(content)}">`
const twitter = (name, content) =>
  content && `<meta name="twitter:${name}" content="${escapeHtml(content)}">`
// Open Graph wants full addresses: a relative one does not work when shared.
const address = (text, name) => (text.trim() ? readWebUrl(text, name).href : '')

export function build(values) {
  const image = address(values.image, 'The image address')
  const handle = values.twitterSite.trim().replace(/^@?/, '@')
  return [
    og('title', oneLine(values.title)),
    og('type', values.type),
    og('url', address(values.url, 'The page address')),
    og('image', image),
    og('image:alt', image && oneLine(values.imageAlt)),
    og('description', oneLine(values.description)),
    og('site_name', values.siteName.trim()),
    ...(values.card === 'none'
      ? []
      : [twitter('card', values.card), twitter('site', handle.length > 1 && handle)]),
  ]
    .filter(Boolean)
    .join('\n')
}

export const examples = [
  {
    values: {
      title: 'How we bake our sourdough',
      description: 'Three days, four ingredients\nand a lot of patience.',
      url: 'https://example.com/blog/sourdough',
      siteName: 'Blue Bottle Bakery',
      image: 'https://example.com/img/sourdough.jpg',
      imageAlt: 'A loaf of sourdough on a wooden board',
      type: 'article',
      twitterSite: 'bluebottle',
    },
    output:
      '<meta property="og:title" content="How we bake our sourdough">\n<meta property="og:type" content="article">\n<meta property="og:url" content="https://example.com/blog/sourdough">\n<meta property="og:image" content="https://example.com/img/sourdough.jpg">\n<meta property="og:image:alt" content="A loaf of sourdough on a wooden board">\n<meta property="og:description" content="Three days, four ingredients and a lot of patience.">\n<meta property="og:site_name" content="Blue Bottle Bakery">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:site" content="@bluebottle">',
  },
  {
    values: { title: 'Tom & "Jerry"', imageAlt: 'ignored without an image', card: 'none' },
    output:
      '<meta property="og:title" content="Tom &amp; &quot;Jerry&quot;">\n<meta property="og:type" content="website">',
  },
  {
    values: { title: 'Hi', card: 'summary', twitterSite: '@me' },
    output:
      '<meta property="og:title" content="Hi">\n<meta property="og:type" content="website">\n<meta name="twitter:card" content="summary">\n<meta name="twitter:site" content="@me">',
  },
]

export const invalid = [
  { values: { title: 'x', image: '/cover.png' } },
  { values: { title: 'x', url: 'page two' } },
]
