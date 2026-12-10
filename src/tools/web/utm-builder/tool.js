// Campaign links: a page address with the UTM parameters analytics tools read.
import { readWebUrl } from '#lib/net/urls.js'

export const outputLabel = 'Campaign link'

const PARAMETERS = [
  ['source', 'Source (utm_source)', 'newsletter', true],
  ['medium', 'Medium (utm_medium)', 'email', false],
  ['campaign', 'Campaign (utm_campaign)', 'spring_sale', false],
  ['term', 'Term (utm_term)', 'running shoes', false],
  ['content', 'Content (utm_content)', 'header_button', false],
]

export const fields = [
  {
    id: 'url',
    type: 'text',
    label: 'Page address',
    default: '',
    placeholder: 'https://example.com/pricing',
    required: true,
    wide: true,
  },
  ...PARAMETERS.map(([id, label, placeholder, required]) => ({
    id,
    type: 'text',
    label,
    default: '',
    placeholder,
    required,
  })),
]

/** Adds the parameters that are filled in; the page's own query and fragment stay. */
export function build(values) {
  const url = readWebUrl(values.url, 'The page address', { addScheme: true })
  for (const [id] of PARAMETERS) {
    const value = values[id].trim()
    if (value) url.searchParams.set(`utm_${id}`, value)
    else url.searchParams.delete(`utm_${id}`)
  }
  return url.href
}

export const examples = [
  {
    values: {
      url: 'https://example.com/pricing',
      source: 'newsletter',
      medium: 'email',
      campaign: 'spring sale',
    },
    output:
      'https://example.com/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=spring+sale',
  },
  {
    values: { url: 'example.com/shop?ref=a&utm_source=old#top', source: 'x', content: 'a&b' },
    output: 'https://example.com/shop?ref=a&utm_source=x&utm_content=a%26b#top',
  },
]

export const invalid = [{ values: { url: 'not a url', source: 'x' } }]
