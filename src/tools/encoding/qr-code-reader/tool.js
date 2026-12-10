// Reading the QR code in a picture, and saying what kind of thing it holds.
import jsQR from 'jsqr'
import { ToolError } from '#toolkit/tool-error.js'

// A photo from a phone is far larger than reading needs, and slow to search.
const LARGEST_SIDE = 1600
// A code drawn at a pixel for each module is too small to find; it is enlarged.
const SMALLEST_SIDE = 400

/**
 * The size to draw a picture at before it is read. `smooth` says whether the
 * browser may blend pixels: yes when shrinking, no when enlarging, which must
 * keep the modules sharp.
 */
export function readingSize(width, height) {
  const longest = Math.max(width, height)
  if (!(longest > 0)) throw new ToolError('This image is empty.')
  let scale = 1
  if (longest > LARGEST_SIDE) scale = LARGEST_SIDE / longest
  else if (longest < SMALLEST_SIDE) scale = Math.ceil(SMALLEST_SIDE / longest)
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    smooth: scale < 1,
  }
}

/** The fields of a Wi-Fi code: WIFI:T:WPA;S:name;P:password;H:true;; */
function wifiDetails(text) {
  const fields = {}
  // Fields end at a semicolon; a backslash keeps the character after it.
  for (const part of text.slice(5).match(/(?:\\.|[^;\\])+/g) ?? []) {
    const colon = part.indexOf(':')
    if (colon < 1) continue
    fields[part.slice(0, colon).toUpperCase()] = part.slice(colon + 1).replace(/\\(.)/g, '$1')
  }
  const open = !fields.T || fields.T.toLowerCase() === 'nopass'
  return [
    { label: 'Network name', value: fields.S ?? '' },
    { label: 'Password', value: fields.P ?? '' },
    { label: 'Security', value: open ? 'None' : fields.T },
    { label: 'Hidden network', value: fields.H?.toLowerCase() === 'true' ? 'Yes' : 'No' },
  ].filter((detail) => detail.value !== '')
}

const KINDS = [
  [/^https?:\/\//i, 'Web address'],
  [/^WIFI:/i, 'Wi-Fi network'],
  [/^BEGIN:VCARD/i, 'Contact card (vCard)'],
  [/^MECARD:/i, 'Contact card (MeCard)'],
  [/^BEGIN:V(EVENT|CALENDAR)/i, 'Calendar event'],
  [/^mailto:/i, 'Email address'],
  [/^tel:/i, 'Phone number'],
  [/^sms(to)?:/i, 'Text message'],
  [/^geo:/i, 'Location'],
  [/^otpauth:\/\//i, 'Sign-in secret for an authenticator app'],
]

/** What a code holds, by how its text starts; and its parts, for a Wi-Fi network. */
export function describeContent(text) {
  const kind = KINDS.find(([pattern]) => pattern.test(text))?.[1] ?? 'Text'
  return { kind, details: kind === 'Wi-Fi network' ? wifiDetails(text) : [] }
}

/**
 * Finds and reads the QR code in a picture, given as its pixels (RGBA, as a
 * canvas gives them). Dark codes on light and light codes on dark are read.
 */
export function readQr({ data, width, height }) {
  const found = jsQR(data, width, height, { inversionAttempts: 'attemptBoth' })
  if (!found) {
    throw new ToolError(
      'No QR code was found in this image. Try a sharper picture, or crop it so that the code fills more of it.',
    )
  }
  return { text: found.data, ...describeContent(found.data) }
}
