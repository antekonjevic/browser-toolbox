import { escapeHtml } from '#lib/markup/escape.js'
import { hexColor, svgDataUri } from '#lib/markup/svg.js'
import { readWebUrl } from '#lib/net/urls.js'
import { ToolError } from '#toolkit/tool-error.js'

export const fields = [
  {
    id: 'name',
    type: 'text',
    label: 'Name',
    default: '',
    placeholder: 'Ada Lovelace',
    required: true,
  },
  {
    id: 'jobTitle',
    type: 'text',
    label: 'Job title',
    default: '',
    placeholder: 'Head of Engineering',
  },
  {
    id: 'company',
    type: 'text',
    label: 'Company',
    default: '',
    placeholder: 'Analytical Engines Ltd',
  },
  { id: 'phone', type: 'text', label: 'Phone', default: '', placeholder: '+44 20 7946 0000' },
  { id: 'email', type: 'text', label: 'Email', default: '', placeholder: 'ada@example.com' },
  { id: 'website', type: 'text', label: 'Website', default: '', placeholder: 'example.com' },
  {
    id: 'image',
    type: 'text',
    label: 'Photo or logo address',
    description: 'A public https address. Mail programs load the image from there.',
    default: '',
    placeholder: 'https://example.com/photo.jpg',
  },
  { id: 'color', type: 'color', label: 'Accent color', default: '#0b7285' },
]

const IMAGE_SIZE = 72
// Stands in for the photo in the preview, where nothing is loaded from other sites.
const STAND_IN = svgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${IMAGE_SIZE} ${IMAGE_SIZE}"><rect width="${IMAGE_SIZE}" height="${IMAGE_SIZE}" fill="#ced4da"/></svg>`,
)

/** What the form says, checked and tidied. */
function read(values) {
  const text = (id) => values[id].trim()
  const phone = text('phone')
  const dial = phone.replace(/[^+\d]/g, '')
  if (phone && !/\d/.test(dial)) throw new ToolError('The phone number has no digits.')
  const email = text('email')
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ToolError('The email address is not complete. It looks like name@example.com.')
  }
  const website = text('website') && readWebUrl(text('website'), 'The website', { addScheme: true })
  const image = text('image') && readWebUrl(text('image'), 'The image address')
  if (image && image.protocol !== 'https:') {
    throw new ToolError('The image address must start with https://, or mail programs block it.')
  }
  return {
    name: text('name'),
    role: [text('jobTitle'), text('company')].filter(Boolean).join(', '),
    phone,
    dial,
    email,
    website: website && website.href,
    // The address as people say it: no scheme, no slash at the end.
    site: website && (website.host + website.pathname + website.search).replace(/\/$/, ''),
    image: image && image.href,
    accent: hexColor(values.color, 'The accent color'),
  }
}

/** The signature as a table with inline styles, the only layout every mail program keeps. */
function signatureHtml(signature, imageAddress) {
  const { name, role, phone, dial, email, website, site, accent } = signature
  const link = (href, label, color) =>
    `<a href="${escapeHtml(href)}" style="color: ${color}; text-decoration: none;">${escapeHtml(label)}</a>`
  const contact = [
    phone && link(`tel:${dial}`, phone, '#333333'),
    email && link(`mailto:${email}`, email, accent),
    website && link(website, site, accent),
  ].filter(Boolean)
  const lines = [
    '<table cellpadding="0" cellspacing="0" border="0" style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.4; color: #333333;">',
    '  <tr>',
    imageAddress &&
      `    <td style="padding-right: 14px; vertical-align: top;"><img src="${escapeHtml(imageAddress)}" alt="${escapeHtml(name)}" width="${IMAGE_SIZE}" height="${IMAGE_SIZE}" style="display: block; border-radius: 6px;"></td>`,
    `    <td style="border-left: 3px solid ${accent}; padding-left: 14px; vertical-align: top;">`,
    `      <div style="font-size: 16px; font-weight: bold; color: #111111;">${escapeHtml(name)}</div>`,
    role && `      <div style="color: #666666;">${escapeHtml(role)}</div>`,
    contact.length > 0 && `      <div style="padding-top: 6px;">${contact.join('<br>')}</div>`,
    '    </td>',
    '  </tr>',
    '</table>',
  ]
  return lines.filter(Boolean).join('\n')
}

/**
 * The signature as HTML and as plain text. `preview` is the same HTML with a
 * grey box in place of the image.
 */
export function build(values) {
  const signature = read(values)
  const { name, role, phone, email, website, image } = signature
  return {
    html: signatureHtml(signature, image),
    preview: signatureHtml(signature, image && STAND_IN),
    text: [name, role, phone, email, website].filter(Boolean).join('\n'),
    hasImage: Boolean(image),
  }
}

export const examples = [
  {
    values: {
      name: 'Ada Lovelace',
      jobTitle: 'Head of Engineering',
      company: 'Analytical Engines Ltd',
      phone: '+44 20 7946 0000',
      email: 'ada@example.com',
      website: 'example.com',
    },
    includes: {
      html: '<table cellpadding="0" cellspacing="0" border="0" style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.4; color: #333333;">\n  <tr>\n    <td style="border-left: 3px solid #0b7285; padding-left: 14px; vertical-align: top;">\n      <div style="font-size: 16px; font-weight: bold; color: #111111;">Ada Lovelace</div>\n      <div style="color: #666666;">Head of Engineering, Analytical Engines Ltd</div>\n      <div style="padding-top: 6px;"><a href="tel:+442079460000" style="color: #333333; text-decoration: none;">+44 20 7946 0000</a><br><a href="mailto:ada@example.com" style="color: #0b7285; text-decoration: none;">ada@example.com</a><br><a href="https://example.com/" style="color: #0b7285; text-decoration: none;">example.com</a></div>\n    </td>\n  </tr>\n</table>',
      text: 'Ada Lovelace\nHead of Engineering, Analytical Engines Ltd\n+44 20 7946 0000\nada@example.com\nhttps://example.com/',
      hasImage: false,
    },
  },
  {
    values: {
      name: 'Sam <Q&A> Lee',
      image: 'https://example.com/sam.png?size=72&v=2',
      color: 'c2255c',
    },
    output: {
      html: '<table cellpadding="0" cellspacing="0" border="0" style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.4; color: #333333;">\n  <tr>\n    <td style="padding-right: 14px; vertical-align: top;"><img src="https://example.com/sam.png?size=72&amp;v=2" alt="Sam &lt;Q&amp;A&gt; Lee" width="72" height="72" style="display: block; border-radius: 6px;"></td>\n    <td style="border-left: 3px solid #c2255c; padding-left: 14px; vertical-align: top;">\n      <div style="font-size: 16px; font-weight: bold; color: #111111;">Sam &lt;Q&amp;A&gt; Lee</div>\n    </td>\n  </tr>\n</table>',
      preview:
        '<table cellpadding="0" cellspacing="0" border="0" style="font-family: Arial, Helvetica, sans-serif; font-size: 14px; line-height: 1.4; color: #333333;">\n  <tr>\n    <td style="padding-right: 14px; vertical-align: top;"><img src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2072%2072%22%3E%3Crect%20width%3D%2272%22%20height%3D%2272%22%20fill%3D%22%23ced4da%22%2F%3E%3C%2Fsvg%3E" alt="Sam &lt;Q&amp;A&gt; Lee" width="72" height="72" style="display: block; border-radius: 6px;"></td>\n    <td style="border-left: 3px solid #c2255c; padding-left: 14px; vertical-align: top;">\n      <div style="font-size: 16px; font-weight: bold; color: #111111;">Sam &lt;Q&amp;A&gt; Lee</div>\n    </td>\n  </tr>\n</table>',
      text: 'Sam <Q&A> Lee',
      hasImage: true,
    },
  },
  {
    values: {
      name: 'Kim Park',
      company: 'Park & Co',
      website: 'https://park.example/team/kim/?ref=mail',
    },
    includes: {
      text: 'Kim Park\nPark & Co\nhttps://park.example/team/kim/?ref=mail',
      hasImage: false,
    },
  },
]

export const invalid = [
  { values: { name: 'A', phone: 'call me' } },
  { values: { name: 'A', email: 'ada@example' } },
  { values: { name: 'A', website: 'not a site' } },
  { values: { name: 'A', image: '/photo.jpg' } },
  { values: { name: 'A', image: 'http://example.com/photo.jpg' } },
  { values: { name: 'A', color: 'teal' } },
]
