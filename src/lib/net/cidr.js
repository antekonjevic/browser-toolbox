// IP addresses as numbers: reading and writing them, networks (CIDR) and
// ranges, for IPv4 and IPv6 alike. Values are BigInts, so both versions share
// the same arithmetic.
import { checkCommas } from '#lib/math/check-commas.js'
import { ToolError } from '#toolkit/tool-error.js'
import { parseIpv4 } from './ip.js'
import { formatV6 } from './random-ip.js'

export const BITS = { 4: 32, 6: 128 }

/** The eight 16-bit groups of an IPv6 address in any written form, or null. */
export function ipv6Groups(text) {
  let source = text.toLowerCase()
  // An IPv4 tail (::ffff:192.0.2.1) stands for the last two groups.
  const tail = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/.exec(source)
  if (tail) {
    const v4 = parseIpv4(tail[2])
    if (!v4) return null
    source = `${tail[1]}${((v4[0] << 8) | v4[1]).toString(16)}:${((v4[2] << 8) | v4[3]).toString(16)}`
  }
  const halves = source.split('::')
  if (halves.length > 2) return null
  const read = (half) => (half === '' ? [] : half.split(':'))
  const head = read(halves[0])
  const rest = halves.length === 2 ? read(halves[1]) : []
  if (![...head, ...rest].every((group) => /^[0-9a-f]{1,4}$/.test(group))) return null
  const missing = 8 - head.length - rest.length
  // "::" stands for at least one group of zeros; without it all eight are written.
  if (halves.length === 2 ? missing < 1 : missing !== 0) return null
  const zeros = Array(halves.length === 2 ? missing : 0).fill('0')
  return [...head, ...zeros, ...rest].map((group) => parseInt(group, 16))
}

/** An address of either version as { version, value }, or null. */
export function readAddress(text) {
  const trimmed = text.trim()
  const v4 = parseIpv4(trimmed)
  if (v4) return { version: 4, value: v4.reduce((sum, part) => sum * 256n + BigInt(part), 0n) }
  const groups = ipv6Groups(trimmed)
  if (!groups) return null
  return { version: 6, value: groups.reduce((sum, group) => (sum << 16n) + BigInt(group), 0n) }
}

/** Reads an address of one version, or throws with a message that shows what one looks like. */
export function needAddress(text, version) {
  const address = readAddress(text)
  if (address && (!version || address.version === version)) return address
  const sample = {
    4: 'an IPv4 address such as 192.0.2.1',
    6: 'an IPv6 address such as 2001:db8::1',
  }
  const wanted = version ? sample[version] : 'an IP address such as 192.0.2.1 or 2001:db8::1'
  throw new ToolError(`“${text.trim()}” is not ${wanted}.`)
}

const groupsOf = (value) =>
  Array.from({ length: 8 }, (_, i) => Number((value >> BigInt(16 * (7 - i))) & 0xffffn))

/** Dotted decimal for IPv4. */
export const formatV4 = (value) =>
  [24n, 16n, 8n, 0n].map((shift) => Number((value >> shift) & 0xffn)).join('.')

/** The short form of an address: dotted decimal, or IPv6 as RFC 5952 writes it. */
export const formatAddress = (version, value) =>
  version === 4 ? formatV4(value) : formatV6(groupsOf(value))

/** IPv6 with all 32 hex digits written. */
export const expandV6 = (value) =>
  groupsOf(value)
    .map((group) => group.toString(16).padStart(4, '0'))
    .join(':')

/** The network mask of a prefix length, as a number. */
export function maskOf(version, prefix) {
  const bits = BigInt(BITS[version])
  return ((1n << bits) - 1n) ^ ((1n << (bits - BigInt(prefix))) - 1n)
}

/** The prefix length of a mask such as 255.255.255.0, or null when its ones are not in one run. */
export function prefixOfMask(value) {
  const inverted = value ^ 0xffffffffn
  if ((inverted & (inverted + 1n)) !== 0n) return null
  return 32 - inverted.toString(2).replace(/^0$/, '').length
}

/**
 * Reads a network: "192.0.2.10/24", "192.0.2.10 255.255.255.0", "2001:db8::/32",
 * or one address (a network of one). Gives the address as typed, and the
 * first and last address of the network.
 */
export function readNetwork(text, version) {
  const trimmed = text.trim()
  const [, addressText, , prefixText, maskText] =
    /^(\S+?)(\/(\d+)|[\s/]+(\d+\.\d+\.\d+\.\d+))?$/.exec(trimmed) ?? []
  if (addressText === undefined) {
    throw new ToolError(
      `“${trimmed}” is not a network. It looks like 192.0.2.0/24 or 2001:db8::/32.`,
    )
  }
  const address = needAddress(addressText, version)
  const bits = BITS[address.version]
  let prefix = bits
  if (prefixText !== undefined) {
    prefix = Number(prefixText)
    if (prefix > bits) {
      throw new ToolError(
        `An IPv${address.version} prefix goes from /0 to /${bits}; this is /${prefix}.`,
      )
    }
  }
  if (maskText !== undefined) {
    const mask = address.version === 4 ? readAddress(maskText) : null
    prefix = mask?.version === 4 ? prefixOfMask(mask.value) : null
    if (prefix === null) {
      throw new ToolError(`“${maskText}” is not a subnet mask. It looks like 255.255.255.0.`)
    }
  }
  const mask = maskOf(address.version, prefix)
  const first = address.value & mask
  const size = 1n << BigInt(bits - prefix)
  return {
    version: address.version,
    address: address.value,
    prefix,
    mask,
    first,
    last: first + size - 1n,
    size,
  }
}

/** "192.0.2.0/24". */
export const formatNetwork = (version, value, prefix) =>
  `${formatAddress(version, value)}/${prefix}`

/**
 * Reads a range: "192.0.2.1 - 192.0.2.20" (also with "to" or only a space
 * between), a network in CIDR form, or one address.
 */
export function readRange(text, version) {
  const trimmed = text.trim()
  const isMask = (part) => {
    const address = readAddress(part)
    return address?.version === 4 && prefixOfMask(address.value) !== null
  }
  const dashed = /^(\S+?)\s*(?:[-–—]|\s+to\s+)\s*(\S+)$/i.exec(trimmed)
  const spaced = /^(\S+)\s+(\S+)$/.exec(trimmed)
  // With only a space between, an address and a mask are a network, not a range.
  const ends = dashed ?? (spaced && !isMask(spaced[2]) ? spaced : null)
  if (!ends) {
    const { version: found, first, last } = readNetwork(trimmed, version)
    return { version: found, first, last }
  }
  const first = needAddress(ends[1], version)
  const last = needAddress(ends[2], version)
  if (first.version !== last.version) {
    throw new ToolError(`“${trimmed}” mixes an IPv4 and an IPv6 address.`)
  }
  if (last.value < first.value) {
    throw new ToolError(`“${trimmed}” ends before it starts: write the lower address first.`)
  }
  return { version: first.version, first: first.value, last: last.value }
}

/** The fewest networks that cover a range exactly, in order: [{ value, prefix }]. */
export function rangeToNetworks(version, first, last) {
  const bits = BITS[version]
  const networks = []
  let start = first
  while (start <= last) {
    // The largest block that starts here: limited by the address's trailing
    // zeros and by how much of the range is left.
    let size = 1n
    let prefix = bits
    while (prefix > 0 && (start & (size * 2n - 1n)) === 0n && start + size * 2n - 1n <= last) {
      size *= 2n
      prefix--
    }
    networks.push({ value: start, prefix })
    start += size
  }
  return networks
}

// Most specific first: the first network an address is in names it.
const KINDS = {
  4: [
    ['0.0.0.0/8', 'This network (0.0.0.0/8)'],
    ['10.0.0.0/8', 'Private network (10.0.0.0/8)'],
    ['100.64.0.0/10', 'Shared address space for carrier-grade NAT (100.64.0.0/10)'],
    ['127.0.0.0/8', 'Loopback (127.0.0.0/8)'],
    ['169.254.0.0/16', 'Link-local (169.254.0.0/16)'],
    ['172.16.0.0/12', 'Private network (172.16.0.0/12)'],
    ['192.0.2.0/24', 'Documentation (192.0.2.0/24)'],
    ['192.168.0.0/16', 'Private network (192.168.0.0/16)'],
    ['198.18.0.0/15', 'Benchmark testing (198.18.0.0/15)'],
    ['198.51.100.0/24', 'Documentation (198.51.100.0/24)'],
    ['203.0.113.0/24', 'Documentation (203.0.113.0/24)'],
    ['224.0.0.0/4', 'Multicast (224.0.0.0/4)'],
    ['255.255.255.255/32', 'Limited broadcast'],
    ['240.0.0.0/4', 'Reserved (240.0.0.0/4)'],
  ],
  6: [
    ['::/128', 'Unspecified address'],
    ['::1/128', 'Loopback'],
    ['::ffff:0:0/96', 'IPv4-mapped address (::ffff:0:0/96)'],
    ['64:ff9b::/96', 'NAT64 (64:ff9b::/96)'],
    ['2001:db8::/32', 'Documentation (2001:db8::/32)'],
    ['2001::/32', 'Teredo tunneling (2001::/32)'],
    ['2002::/16', '6to4 (2002::/16)'],
    ['3fff::/20', 'Documentation (3fff::/20)'],
    ['fc00::/7', 'Unique local address (fc00::/7)'],
    ['fe80::/10', 'Link-local (fe80::/10)'],
    ['ff00::/8', 'Multicast (ff00::/8)'],
    ['2000::/3', 'Global unicast (public)'],
  ],
}
const KIND_NETWORKS = Object.fromEntries(
  Object.entries(KINDS).map(([version, list]) => [
    version,
    list.map(([network, name]) => ({ ...readNetwork(network), name })),
  ]),
)

/** What an address is for: "Private network (10.0.0.0/8)", "Public", "Loopback"… */
export function addressKind(version, value) {
  const found = KIND_NETWORKS[version].find(({ first, last }) => value >= first && value <= last)
  return found?.name ?? (version === 4 ? 'Public' : 'Reserved')
}

/** A whole number with thousands separators, of any size. */
export const formatCount = (value) => value.toString().replace(/\B(?=(\d{3})+$)/g, ',')

/** Reads an address written as one whole number: decimal, hex (0x…) or binary (0b…). */
export function readNumber(text, version) {
  checkCommas(text)
  const clean = text.replace(/[\s,_]/g, '')
  if (!/^(\d+|0x[0-9a-f]+|0b[01]+)$/i.test(clean)) {
    throw new ToolError(
      `“${text.trim()}” is not a whole number. Write it in decimal, or in hex with 0x in front.`,
    )
  }
  const value = BigInt(clean)
  const highest = (1n << BigInt(BITS[version])) - 1n
  if (value > highest) {
    throw new ToolError(
      `${text.trim()} is too large for an IPv${version} address: the highest is ${formatCount(highest)}.`,
    )
  }
  return value
}
