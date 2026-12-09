// MAC addresses (EUI-48): reading any written form and writing a chosen one.
import { ToolError } from '#toolkit/tool-error.js'

export const MAC_STYLE_FIELD = {
  id: 'style',
  type: 'select',
  label: 'Format',
  data: [
    { value: 'colons', label: 'Colons (00:1a:2b:3c:4d:5e)' },
    { value: 'hyphens', label: 'Hyphens (00-1a-2b-3c-4d-5e)' },
    { value: 'dots', label: 'Dots (001a.2b3c.4d5e)' },
    { value: 'none', label: 'No separators (001a2b3c4d5e)' },
  ],
  default: 'colons',
}

export const MAC_CASE_FIELD = {
  id: 'uppercase',
  type: 'switch',
  label: 'Uppercase letters',
  default: false,
}

/** The hex digits of a MAC address or of the start of one, or null. Groups may lack their leading zero. */
export function macDigits(text) {
  const trimmed = text.trim()
  const groups = trimmed.split(/[:-]/)
  // 0:1a:2b:3:4d:5e, as some systems print it: each group is one byte.
  if (groups.length > 1) {
    if (!groups.every((group) => /^[0-9a-f]{1,2}$/i.test(group))) return null
    return groups
      .map((group) => group.padStart(2, '0'))
      .join('')
      .toLowerCase()
  }
  const digits = trimmed.replace(/[.\s]/g, '')
  return /^[0-9a-f]+$/i.test(digits) ? digits.toLowerCase() : null
}

/** The six bytes of a MAC address in any written form. */
export function readMac(text) {
  const digits = macDigits(text)
  if (digits?.length !== 12) {
    throw new ToolError(
      `“${text.trim()}” is not a MAC address. It has 12 hex digits, such as 00:1A:2B:3C:4D:5E.`,
    )
  }
  return digits.match(/../g).map((pair) => parseInt(pair, 16))
}

/** Writes six bytes in one of the usual forms. */
export function formatMac(bytes, { style = 'colons', uppercase = false } = {}) {
  const pairs = bytes.map((byte) => byte.toString(16).padStart(2, '0'))
  const text = {
    colons: pairs.join(':'),
    hyphens: pairs.join('-'),
    dots: [0, 2, 4].map((i) => pairs[i] + pairs[i + 1]).join('.'),
    none: pairs.join(''),
  }[style]
  return uppercase ? text.toUpperCase() : text
}
