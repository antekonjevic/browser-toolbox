import { Buffer } from 'node:buffer'
import { createDecipheriv, pbkdf2Sync } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { base64ToBytes, bytesToBase64 } from '#lib/binary/base64.js'
import { ToolError } from '#toolkit/tool-error.js'
import { seededRandom } from './random.js'
import {
  CIPHER_ITERATIONS,
  CIPHER_MOST_ITERATIONS,
  decryptText,
  encryptText,
} from './text-cipher.js'

const QUICK = 1000
const TEXT = 'Meet me at the old bridge at nine. \u{1f309}'

/** The message with its bytes changed by `change`. */
const changed = (message, change) => {
  const bytes = base64ToBytes(message)
  change(bytes)
  return bytesToBase64(bytes)
}

describe('encryptText and decryptText', () => {
  it('gives back the text with the right password', async () => {
    for (const text of [TEXT, '', 'a', 'line one\nline two\n', 'x'.repeat(10_000)]) {
      const message = await encryptText(text, 'p\u{e4}ssword', seededRandom(1), QUICK)
      expect(message).toMatch(/^[A-Za-z0-9+/]+={0,2}$/)
      expect(await decryptText(message, 'p\u{e4}ssword')).toBe(text)
    }
  })

  it('makes another message every time', async () => {
    const random = seededRandom(2)
    const first = await encryptText(TEXT, 'secret', random, QUICK)
    const second = await encryptText(TEXT, 'secret', random, QUICK)
    expect(second).not.toBe(first)
    expect(second).toHaveLength(first.length)
    expect(await decryptText(second, 'secret')).toBe(TEXT)
  })

  it('writes the format it says: version, iterations, salt, nonce, AES-256-GCM', async () => {
    const message = await encryptText(TEXT, 'secret', seededRandom(3))
    const bytes = Buffer.from(message, 'base64')
    expect(bytes[0]).toBe(1)
    expect(bytes.readUInt32BE(1)).toBe(CIPHER_ITERATIONS)
    expect(CIPHER_ITERATIONS).toBe(600_000)
    // Read again with another implementation.
    const key = pbkdf2Sync('secret', bytes.subarray(5, 21), 600_000, 32, 'sha256')
    const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(21, 33))
    decipher.setAAD(bytes.subarray(0, 5))
    decipher.setAuthTag(bytes.subarray(-16))
    const plain = Buffer.concat([decipher.update(bytes.subarray(33, -16)), decipher.final()])
    expect(plain.toString('utf8')).toBe(TEXT)
    expect(await decryptText(message, 'secret')).toBe(TEXT)
  })

  it('reads a message that was wrapped into lines', async () => {
    const message = await encryptText(TEXT, 'secret', seededRandom(4), QUICK)
    const wrapped = ` ${message.match(/.{1,40}/g).join('\n')}\n`
    expect(await decryptText(wrapped, 'secret')).toBe(TEXT)
  })

  it('does not decrypt with another password, or after a change', async () => {
    const message = await encryptText(TEXT, 'secret', seededRandom(5), QUICK)
    const refused = 'the password is wrong, or the message was changed'
    await expect(decryptText(message, 'Secret')).rejects.toThrow(refused)
    // The header (here: one round more), the salt, the nonce, the text and the tag.
    for (const at of [4, 5, 21, 33, -1]) {
      const other = changed(message, (bytes) => {
        bytes[at < 0 ? bytes.length + at : at] ^= 1
      })
      await expect(decryptText(other, 'secret'), `byte ${at}`).rejects.toThrow(refused)
    }
    await expect(decryptText(message.slice(0, -8), 'secret')).rejects.toThrow(refused)
  })

  it.each([
    ['not base64 at all!', 'it is not Base64'],
    ['', 'it is too short'],
    ['AQAJJ8A=', 'it is too short'],
  ])('says what is wrong with "%s"', async (message, expected) => {
    await expect(decryptText(message, 'secret')).rejects.toThrow(ToolError)
    await expect(decryptText(message, 'secret')).rejects.toThrow(expected)
  })

  it('refuses another format number and unreasonable round counts', async () => {
    const message = await encryptText(TEXT, 'secret', seededRandom(6), QUICK)
    const withRounds = (rounds) =>
      changed(message, (bytes) => new DataView(bytes.buffer).setUint32(1, rounds))
    await expect(
      decryptText(
        changed(message, (bytes) => {
          bytes[0] = 2
        }),
        'secret',
      ),
    ).rejects.toThrow('format number 2')
    await expect(decryptText(withRounds(0), 'secret')).rejects.toThrow('asks for 0 rounds')
    await expect(decryptText(withRounds(CIPHER_MOST_ITERATIONS + 1), 'secret')).rejects.toThrow(
      'asks for 10,000,001 rounds of key making; this page does from 1 to 10,000,000',
    )
  })

  it('asks for a password', async () => {
    const message = await encryptText(TEXT, 'secret', seededRandom(7), QUICK)
    await expect(encryptText(TEXT, '', seededRandom(7))).rejects.toThrow('Enter a password.')
    await expect(decryptText(message, '')).rejects.toThrow('Enter a password.')
  })
})
