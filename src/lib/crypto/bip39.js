// BIP39: random bytes written as words that are easy to copy by hand, and the
// seed a wallet makes from those words.
import { utf8 } from '#lib/binary/bytes.js'
import { ToolError } from '#toolkit/tool-error.js'
import { BIP39_WORDS } from './bip39-words.js'

/** How many words a phrase can have: 3 for every 32 bits of randomness. */
export const BIP39_SIZES = [12, 15, 18, 21, 24]

/** The random bytes behind a phrase of this many words. */
export const entropyBytes = (words) => (words / 3) * 4

/**
 * The words for these random bytes (16, 20, 24, 28 or 32 of them). The first
 * bits of their SHA-256 hash are added as a checksum, one bit for every 32,
 * and every 11 bits are one word.
 */
export async function entropyToMnemonic(entropy) {
  if (!BIP39_SIZES.includes((entropy.length / 4) * 3)) {
    throw new ToolError('A phrase is made from 16, 20, 24, 28 or 32 random bytes.')
  }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', entropy))
  const bits = [...entropy, hash[0]].map((byte) => byte.toString(2).padStart(8, '0')).join('')
  const count = (entropy.length / 4) * 3
  return Array.from(
    { length: count },
    (_, index) => BIP39_WORDS[parseInt(bits.slice(index * 11, index * 11 + 11), 2)],
  ).join(' ')
}

/**
 * The 64-byte seed of a phrase: PBKDF2-HMAC-SHA-512 with 2,048 rounds, salted
 * with "mnemonic" and the passphrase. The phrase is not checked here: any
 * text has a seed.
 */
export async function mnemonicToSeed(mnemonic, passphrase = '') {
  const key = await crypto.subtle.importKey(
    'raw',
    utf8(mnemonic.normalize('NFKD')),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const salt = utf8(`mnemonic${passphrase}`.normalize('NFKD'))
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-512', salt, iterations: 2048 },
    key,
    512,
  )
  return new Uint8Array(bits)
}
