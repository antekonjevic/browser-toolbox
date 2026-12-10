// BLAKE3: a tree of 1,024-byte chunks, each hashed in 64-byte blocks.
// Hashing only; the keyed and key-derivation modes are left out.
// https://github.com/BLAKE3-team/BLAKE3-specs

const IV = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
]
const PERMUTATION = [2, 6, 3, 10, 7, 0, 4, 13, 1, 11, 12, 5, 9, 14, 15, 8]
const CHUNK = 1024
const BLOCK = 64
const CHUNK_START = 1
const CHUNK_END = 2
const PARENT = 4
const ROOT = 8

/** The most bytes of output this gives. */
export const BLAKE3_MOST = 1024

function mix(v, a, b, c, d, x, y) {
  v[a] = (v[a] + v[b] + x) | 0
  v[d] = ((v[d] ^ v[a]) >>> 16) | ((v[d] ^ v[a]) << 16)
  v[c] = (v[c] + v[d]) | 0
  v[b] = ((v[b] ^ v[c]) >>> 12) | ((v[b] ^ v[c]) << 20)
  v[a] = (v[a] + v[b] + y) | 0
  v[d] = ((v[d] ^ v[a]) >>> 8) | ((v[d] ^ v[a]) << 24)
  v[c] = (v[c] + v[d]) | 0
  v[b] = ((v[b] ^ v[c]) >>> 7) | ((v[b] ^ v[c]) << 25)
}

/** The 16 words the compression gives for a chaining value and a block. */
function compress(chain, block, counter, length, flags) {
  const v = new Int32Array(16)
  v.set(chain)
  v.set(IV.slice(0, 4), 8)
  v[12] = counter
  // Counters past 2^32 chunks (four terabytes) do not happen here.
  v[13] = 0
  v[14] = length
  v[15] = flags
  let m = block
  for (let round = 0; round < 7; round++) {
    mix(v, 0, 4, 8, 12, m[0], m[1])
    mix(v, 1, 5, 9, 13, m[2], m[3])
    mix(v, 2, 6, 10, 14, m[4], m[5])
    mix(v, 3, 7, 11, 15, m[6], m[7])
    mix(v, 0, 5, 10, 15, m[8], m[9])
    mix(v, 1, 6, 11, 12, m[10], m[11])
    mix(v, 2, 7, 8, 13, m[12], m[13])
    mix(v, 3, 4, 9, 14, m[14], m[15])
    m = PERMUTATION.map((from) => m[from])
  }
  for (let i = 0; i < 8; i++) {
    v[i] ^= v[i + 8]
    v[i + 8] ^= chain[i]
  }
  return v
}

/** Up to 64 bytes as 16 little-endian words, with zeros after them. */
function words(bytes, start, end) {
  const block = new Uint8Array(BLOCK)
  block.set(bytes.subarray(start, end))
  const view = new DataView(block.buffer)
  return Array.from({ length: 16 }, (_, i) => view.getInt32(i * 4, true))
}

/**
 * What a chunk comes to: the input of its last compression, not yet run, so
 * that it can still become the root.
 */
function chunkOutput(bytes, start, end, index) {
  let chain = IV
  let flags = CHUNK_START
  let at = start
  // Every block but the last; an empty chunk still has its one, empty, block.
  for (; end - at > BLOCK; at += BLOCK) {
    chain = compress(chain, words(bytes, at, at + BLOCK), index, BLOCK, flags).subarray(0, 8)
    flags = 0
  }
  return {
    chain,
    block: words(bytes, at, end),
    counter: index,
    length: end - at,
    flags: flags | CHUNK_END,
  }
}

const parentOutput = (left, right) => ({
  chain: IV,
  block: [...left, ...right],
  counter: 0,
  length: BLOCK,
  flags: PARENT,
})

const chainOf = ({ chain, block, counter, length, flags }) =>
  compress(chain, block, counter, length, flags).subarray(0, 8)

/** The BLAKE3 hash of a Uint8Array: 32 bytes, or `size` bytes up to 1,024. */
export function blake3(bytes, size = 32) {
  // The chaining values of the subtrees that are complete, largest first.
  const stack = []
  const chunks = Math.max(1, Math.ceil(bytes.length / CHUNK))
  let output
  for (let index = 0; index < chunks; index++) {
    const start = index * CHUNK
    output = chunkOutput(bytes, start, Math.min(start + CHUNK, bytes.length), index)
    if (index === chunks - 1) break
    // A finished chunk joins its left neighbours while they form whole pairs.
    let chain = chainOf(output)
    for (let done = index + 1; done % 2 === 0; done /= 2) {
      chain = chainOf(parentOutput(stack.pop(), chain))
    }
    stack.push(chain)
  }
  while (stack.length > 0) output = parentOutput(stack.pop(), chainOf(output))

  const out = new Uint8Array(Math.ceil(size / BLOCK) * BLOCK)
  const view = new DataView(out.buffer)
  for (let block = 0; block * BLOCK < size; block++) {
    const v = compress(output.chain, output.block, block, output.length, output.flags | ROOT)
    v.forEach((word, i) => view.setInt32(block * BLOCK + i * 4, word, true))
  }
  return out.subarray(0, size)
}
