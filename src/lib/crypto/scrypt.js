// scrypt (RFC 7914): a password hash that needs a lot of memory on purpose.
// PBKDF2 comes from Web Crypto; the memory-hard middle part is here.
import { ToolError } from '#toolkit/tool-error.js'

/** The most memory a run may take: the work area is 128 × N × r bytes. */
export const SCRYPT_MOST_MEMORY = 256 * 1024 * 1024

async function pbkdf2(password, salt, size) {
  const key = await crypto.subtle.importKey('raw', password, 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 1 },
    key,
    size * 8,
  )
  return new Uint8Array(bits)
}

const turn = (value, bits) => (value << bits) | (value >>> (32 - bits))

/** The Salsa20 core with 8 rounds, on the 16 words at `at`. */
function salsa(x, at) {
  const start = x.slice(at, at + 16)
  const z = start.slice()
  const quarter = (a, b, c, d) => {
    z[b] ^= turn((z[a] + z[d]) | 0, 7)
    z[c] ^= turn((z[b] + z[a]) | 0, 9)
    z[d] ^= turn((z[c] + z[b]) | 0, 13)
    z[a] ^= turn((z[d] + z[c]) | 0, 18)
  }
  for (let round = 0; round < 4; round++) {
    quarter(0, 4, 8, 12)
    quarter(5, 9, 13, 1)
    quarter(10, 14, 2, 6)
    quarter(15, 3, 7, 11)
    quarter(0, 1, 2, 3)
    quarter(5, 6, 7, 4)
    quarter(10, 11, 8, 9)
    quarter(15, 12, 13, 14)
  }
  for (let i = 0; i < 16; i++) x[at + i] = (z[i] + start[i]) | 0
}

/** Mixes the 2r blocks of 16 words in `block`, using `spare` as room to work in. */
function blockMix(block, spare, r) {
  const count = 2 * r
  const last = new Int32Array(block.subarray((count - 1) * 16, count * 16))
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 16; j++) last[j] ^= block[i * 16 + j]
    salsa(last, 0)
    // Blocks with an even number go to the first half, the others to the second.
    spare.set(last, (i % 2 === 0 ? i / 2 : r + (i - 1) / 2) * 16)
  }
  block.set(spare)
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 0))
// How many mixing steps run before the page gets a moment for itself.
const STEPS_A_TURN = 2048

/**
 * The memory-hard part, on one block of 32 × r words. It stops for a moment
 * now and then so that the page stays alive, and gives up (with false) when
 * `alive()` says that nobody waits for the result any more.
 */
async function roMix(block, n, r, alive) {
  const size = 32 * r
  const memory = new Int32Array(n * size)
  const spare = new Int32Array(size)
  for (let i = 0; i < n; i++) {
    memory.set(block, i * size)
    blockMix(block, spare, r)
    if (i % STEPS_A_TURN === STEPS_A_TURN - 1) {
      await pause()
      if (!alive()) return false
    }
  }
  for (let i = 0; i < n; i++) {
    // The last block's first word picks which stored block to mix in. N is a power of 2.
    const from = (block[size - 16] & (n - 1)) * size
    for (let j = 0; j < size; j++) block[j] ^= memory[from + j]
    blockMix(block, spare, r)
    if (i % STEPS_A_TURN === STEPS_A_TURN - 1) {
      await pause()
      if (!alive()) return false
    }
  }
  return true
}

/** Refuses parameters scrypt does not allow, or that would need too much memory. */
export function checkScrypt({ n, r, p, size }) {
  if (!Number.isInteger(n) || n < 2 || (n & (n - 1)) !== 0) {
    throw new ToolError('N must be a power of 2, 2 or more.')
  }
  for (const [value, name] of [
    [r, 'r'],
    [p, 'p'],
    [size, 'The length'],
  ]) {
    if (!Number.isInteger(value) || value < 1) {
      throw new ToolError(`${name} must be a whole number, 1 or more.`)
    }
  }
  if (p > 64) throw new ToolError('p can be 64 at most.')
  // The work area of one block (128 × N × r bytes), or the p blocks that wait their turn.
  const memory = 128 * r * Math.max(n, p)
  if (memory > SCRYPT_MOST_MEMORY) {
    const megabytes = Math.round(memory / 2 ** 20).toLocaleString('en-US')
    throw new ToolError(`N, r and p ask for ${megabytes} MB of memory; this page stops at 256 MB.`)
  }
  if (size > 1024) throw new ToolError('The length can be 1,024 bytes at most.')
}

/**
 * scrypt of a password and a salt (both Uint8Arrays): `size` bytes. `n` is
 * the cost (a power of 2), `r` the block size and `p` the parallelism. Gives
 * null when `alive()` turns false before it is done.
 */
export async function scrypt(password, salt, { n, r, p, size }, alive = () => true) {
  checkScrypt({ n, r, p, size })
  const words = 32 * r
  const start = await pbkdf2(password, salt, p * 128 * r)
  const view = new DataView(start.buffer)
  for (let part = 0; part < p; part++) {
    const block = new Int32Array(words)
    const at = part * words * 4
    for (let i = 0; i < words; i++) block[i] = view.getInt32(at + i * 4, true)
    if (!(await roMix(block, n, r, alive))) return null
    for (let i = 0; i < words; i++) view.setInt32(at + i * 4, block[i], true)
  }
  return pbkdf2(password, start, size)
}
