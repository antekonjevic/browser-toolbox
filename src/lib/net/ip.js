// Recognising IP addresses, ranges and host names as people write them.

/** An IPv4 address as four numbers, or null. Leading zeros are refused: they read as octal in places. */
export function parseIpv4(text) {
  const parts = text.split('.')
  if (parts.length !== 4 || !parts.every((part) => /^(0|[1-9]\d{0,2})$/.test(part))) return null
  const numbers = parts.map(Number)
  return numbers.every((number) => number <= 255) ? numbers : null
}

/** Whether the text is an IPv6 address, in any of its written forms. */
export function isIpv6(text) {
  if (!/^[0-9a-f:.]+$/i.test(text) || !text.includes(':')) return false
  try {
    // The URL parser knows every form: "::", embedded IPv4, and what is one group too many.
    new URL(`http://[${text}]/`)
    return true
  } catch {
    return false
  }
}

/** Whether the text is an address of the given version (4 or 6), alone or as a CIDR range. */
export function isAddressOrRange(text, version) {
  const [address, prefix, ...rest] = text.split('/')
  if (rest.length > 0) return false
  const valid = version === 4 ? parseIpv4(address) !== null : isIpv6(address)
  if (!valid || prefix === undefined) return valid
  return /^\d{1,3}$/.test(prefix) && Number(prefix) <= (version === 4 ? 32 : 128)
}

/** Whether the text is a host name such as mail.example.com (with at least one dot). */
export function isDomain(text) {
  return (
    text.length <= 253 &&
    /^(?=.*[a-z])([a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/i.test(text)
  )
}
