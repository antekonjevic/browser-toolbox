// Random IP addresses, with the ranges that are not ordinary public addresses.

// IPv4 blocks set aside for special use (RFC 6890 and the IANA registry):
// [first address as a number, prefix length].
const quad = (a, b, c, d) => ((a << 24) | (b << 16) | (c << 8) | d) >>> 0
const RESERVED_V4 = [
  [quad(0, 0, 0, 0), 8], // "this network"
  [quad(10, 0, 0, 0), 8], // private
  [quad(100, 64, 0, 0), 10], // shared address space (carrier NAT)
  [quad(127, 0, 0, 0), 8], // loopback
  [quad(169, 254, 0, 0), 16], // link-local
  [quad(172, 16, 0, 0), 12], // private
  [quad(192, 0, 0, 0), 24], // protocol assignments
  [quad(192, 0, 2, 0), 24], // documentation
  [quad(192, 88, 99, 0), 24], // 6to4 relay
  [quad(192, 168, 0, 0), 16], // private
  [quad(198, 18, 0, 0), 15], // benchmarking
  [quad(198, 51, 100, 0), 24], // documentation
  [quad(203, 0, 113, 0), 24], // documentation
  [quad(224, 0, 0, 0), 4], // multicast
  [quad(240, 0, 0, 0), 4], // reserved, and broadcast
]

/** Whether an IPv4 address (as a 32-bit number) is in a special-use block. */
export function isReservedV4(address) {
  return RESERVED_V4.some(
    ([first, prefix]) => address >>> (32 - prefix) === first >>> (32 - prefix),
  )
}

export function formatV4(address) {
  return [24, 16, 8, 0].map((shift) => (address >>> shift) & 0xff).join('.')
}

/** A random IPv4 address; with `publicOnly`, never one from a special-use block. */
export function randomV4(random, publicOnly = false) {
  for (;;) {
    const address = random.int(2 ** 32)
    if (!publicOnly || !isReservedV4(address)) return formatV4(address)
  }
}

/**
 * Writes eight 16-bit groups the short way (RFC 5952): lowercase, no leading
 * zeros, and the longest run of two or more zero groups as "::".
 */
export function formatV6(groups) {
  let best = { start: -1, length: 1 }
  for (let start = 0; start < 8; start++) {
    let length = 0
    while (start + length < 8 && groups[start + length] === 0) length++
    if (length > best.length) best = { start, length }
  }
  const hex = groups.map((group) => group.toString(16))
  if (best.start === -1) return hex.join(':')
  const head = hex.slice(0, best.start).join(':')
  const tail = hex.slice(best.start + best.length).join(':')
  return `${head}::${tail}`
}

/** Whether an address inside 2000::/3 is set aside for something other than ordinary hosts. */
export function isReservedV6(groups) {
  const [first, second] = groups
  return (
    (first === 0x2001 && second < 0x0200) || // Teredo and other protocol assignments
    (first === 0x2001 && second === 0x0db8) || // documentation
    first === 0x2002 || // 6to4
    (first === 0x3fff && second < 0x1000) // documentation
  )
}

/** A random IPv6 address; with `publicOnly`, a global unicast one (2000::/3). */
export function randomV6(random, publicOnly = false) {
  for (;;) {
    const bytes = random.bytes(16)
    const groups = Array.from({ length: 8 }, (_, i) => (bytes[i * 2] << 8) | bytes[i * 2 + 1])
    if (publicOnly) groups[0] = 0x2000 | (groups[0] & 0x1fff)
    if (!publicOnly || !isReservedV6(groups)) return formatV6(groups)
  }
}
