// Random identifiers other than UUIDs.
import { ToolError } from '#toolkit/tool-error.js'

/**
 * A string of `length` characters, each picked evenly from `alphabet`
 * (a string of distinct characters).
 */
export function randomString(random, alphabet, length) {
  const chars = Array.from(alphabet)
  if (chars.length === 0) throw new ToolError('Choose at least one character to pick from.')
  let text = ''
  for (let i = 0; i < length; i++) text += chars[random.int(chars.length)]
  return text
}

// Crockford's Base32: no I, L, O or U.
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

/**
 * A ULID: 48 bits of Unix time in milliseconds, then 80 random bits, as 26
 * Crockford Base32 characters. ULIDs sort by the time they were made.
 */
export function ulid(random, now) {
  let time = now.getTime()
  let head = ''
  for (let i = 0; i < 10; i++) {
    head = CROCKFORD[time % 32] + head
    time = Math.floor(time / 32)
  }
  return head + randomString(random, CROCKFORD, 16)
}

export const NANOID_ALPHABETS = {
  urlSafe: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-',
  alphanumeric: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  lowercase: 'abcdefghijklmnopqrstuvwxyz0123456789',
  // Without characters that look alike, such as 1, l, I, 0, O and o.
  noLookalikes: '346789ABCDEFGHJKLMNPQRTUVWXYabcdefghijkmnpqrtwxyz',
  numbers: '0123456789',
  hex: '0123456789abcdef',
}
