import { createHash } from 'node:crypto'
import { crc32 } from 'node:zlib'
import { describe, expect, it, vi } from 'vitest'
import { seededRandom } from '#lib/crypto/random.js'
import { ToolError } from '#toolkit/tool-error.js'
import { HASHES_FIELD, compareHash, hashFile } from './tool.js'

const bytes = seededRandom(1).bytes(10_000)
const file = new File([bytes], 'data.bin')
const node = (name) => createHash(name).update(bytes).digest('hex')
const ALL = HASHES_FIELD.data.map((item) => item.value)

describe('hashFile', () => {
  it('gives the chosen hashes, in the order of the list', async () => {
    expect(await hashFile(file, ALL)).toEqual([
      { id: 'md5', name: 'MD5', hex: node('md5') },
      { id: 'sha1', name: 'SHA-1', hex: node('sha1') },
      { id: 'sha256', name: 'SHA-256', hex: node('sha256') },
      { id: 'sha512', name: 'SHA-512', hex: node('sha512') },
      { id: 'crc32', name: 'CRC-32', hex: crc32(bytes).toString(16).padStart(8, '0') },
    ])
    expect(await hashFile(file, ['sha256', 'md5'])).toEqual([
      { id: 'md5', name: 'MD5', hex: node('md5') },
      { id: 'sha256', name: 'SHA-256', hex: node('sha256') },
    ])
    expect(HASHES_FIELD.default).toEqual(['md5', 'sha1', 'sha256'])
  })

  it('gives the same however small the pieces, and says how far it is', async () => {
    const onProgress = vi.fn()
    const [result] = await hashFile(file, ['sha256'], { piece: 3000, onProgress })
    expect(result.hex).toBe(node('sha256'))
    expect(onProgress.mock.calls.map(([done]) => done)).toEqual([3000, 6000, 9000, 10_000])
  })

  it('hashes an empty file without reading anything', async () => {
    const onProgress = vi.fn()
    const [result] = await hashFile(new File([], 'empty'), ['sha256'], { onProgress })
    expect(result.hex).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    expect(onProgress).not.toHaveBeenCalled()
  })

  it('stops when nobody waits for the result', async () => {
    let asked = 0
    const onProgress = vi.fn()
    const result = await hashFile(file, ['sha256'], {
      piece: 1000,
      onProgress,
      alive: () => ++asked < 3,
    })
    expect(result).toBeNull()
    expect(onProgress).toHaveBeenCalledTimes(2)
  })

  it('asks for a hash to be chosen', async () => {
    await expect(hashFile(file, [])).rejects.toThrow(ToolError)
    await expect(hashFile(file, ['sha999'])).rejects.toThrow('Choose at least one hash.')
  })

  it('says so when the file can no longer be read', async () => {
    const gone = {
      size: 10,
      slice: () => ({ arrayBuffer: () => Promise.reject(new Error('NotReadableError')) }),
    }
    await expect(hashFile(gone, ['md5'])).rejects.toThrow('The file could not be read.')
  })
})

describe('compareHash', () => {
  const results = [
    { id: 'md5', name: 'MD5', hex: node('md5') },
    { id: 'sha256', name: 'SHA-256', hex: node('sha256') },
  ]
  const sha256 = node('sha256')

  it('has nothing to say while nothing is pasted', () => {
    expect(compareHash('', results)).toBeNull()
    expect(compareHash('  \n', results)).toBeNull()
    expect(compareHash('SHA256:', results)).toBeNull()
  })

  it.each([
    ['as it is', (hash) => hash],
    ['in capitals with spaces around', (hash) => `  ${hash.toUpperCase()}\n`],
    ['with colons between the bytes', (hash) => hash.match(/../g).join(':')],
    ['with spaces between the bytes', (hash) => hash.match(/../g).join(' ').toUpperCase()],
    ['with its name in front', (hash) => `SHA256: ${hash}`],
    ['with another way of writing its name', (hash) => `sha-256=${hash}`],
    ['as sha256sum prints it', (hash) => `${hash}  ubuntu.iso`],
    ['as the BSD tools print it', (hash) => `SHA256 (${hash}`],
  ])('finds the hash %s', (_, write) => {
    expect(compareHash(write(sha256), results)).toEqual({
      match: true,
      text: 'Match: this is the SHA-256 hash of the file.',
    })
  })

  it('names the hash it matches', () => {
    expect(compareHash(node('md5'), results).text).toBe('Match: this is the MD5 hash of the file.')
  })

  it('says when the hash is another one', () => {
    const other = sha256.replace(/.$/, (digit) => (digit === '0' ? '1' : '0'))
    expect(compareHash(other, results)).toEqual({
      match: false,
      text: 'No match: the SHA-256 hash of the file is a different one.',
    })
  })

  it('says when the hash is of a kind that was not chosen, or of no kind', () => {
    expect(compareHash(node('sha1'), results)).toEqual({
      match: false,
      text: 'Not compared: this has the length of a SHA-1 hash. Choose SHA-1 above to compare it.',
    })
    expect(compareHash('abcdef', results)).toEqual({
      match: false,
      text: 'No match: this has 6 hex digits, which is the length of none of these hashes.',
    })
  })

  it('says when it is no hash at all', () => {
    expect(compareHash('hello world', results)).toEqual({
      match: false,
      text: 'This is not a hash in hexadecimal (the digits 0 to 9 and a to f).',
    })
  })
})
