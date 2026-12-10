// The time hidden in an identifier: UUIDs (versions 1, 6 and 7), Snowflake IDs
// and MongoDB ObjectIds.
import { checkCommas } from '#lib/math/check-commas.js'
import { ToolError } from '#toolkit/tool-error.js'

// 100-nanosecond steps from 15 October 1582, where UUID time starts, to 1970.
const GREGORIAN_OFFSET = 0x01b21dd213814000n

const VERSIONS = {
  1: 'time and the address of a network card',
  2: 'DCE security, with a time',
  3: 'the MD5 hash of a name',
  4: 'random',
  5: 'the SHA-1 hash of a name',
  6: 'time, in sortable order, and a node',
  7: 'Unix time, then random bits',
  8: 'custom',
}

/**
 * Reads a UUID (hyphens, braces, uppercase and the urn:uuid: prefix are all
 * fine). Gives its version and what that version is made of; for versions 1,
 * 6 and 7 also `ms`, the time inside it as Unix milliseconds, and for 1 and 6
 * the clock sequence and node.
 */
export function readUuid(text) {
  const hex = text
    .trim()
    .replace(/^urn:uuid:/i, '')
    .replace(/^\{(.*)\}$/, '$1')
    .replace(/-/g, '')
    .toLowerCase()
  if (!/^[0-9a-f]{32}$/.test(hex)) {
    throw new ToolError(
      `“${text.trim()}” is not a UUID. It has 32 hex digits, such as 018f3c2e-7b6a-7cde-8f01-23456789abcd.`,
    )
  }
  const uuid = hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
  const version = parseInt(hex[12], 16)
  const made = VERSIONS[version] ?? 'not a version in use'
  const result = { uuid, version, made }
  if (hex === '0'.repeat(32) || hex === 'f'.repeat(32)) {
    return { ...result, made: hex[0] === '0' ? 'the nil UUID' : 'the max UUID' }
  }
  const [low, mid, high] = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(13, 16)]
  if (version === 7) return { ...result, ms: parseInt(low + mid, 16) }
  if (version !== 1 && version !== 6) return result
  // Version 1 stores the low bits of the time first; version 6 the high bits.
  const ticks = BigInt(`0x${version === 1 ? high + mid + low : low + mid + high}`)
  return {
    ...result,
    ms: Number((ticks - GREGORIAN_OFFSET) / 10000n),
    clockSequence: parseInt(hex.slice(16, 20), 16) & 0x3fff,
    node: hex.slice(20).match(/../g).join(':'),
  }
}

export const SNOWFLAKE_EPOCHS = {
  // 4 November 2010, 01:42:54.657 UTC.
  x: 1288834974657,
  // The first second of 2015.
  discord: 1420070400000,
}

/**
 * Splits a Snowflake ID: 41 bits of milliseconds since `epoch`, then 10 bits
 * that say which machine made it (two fields of 5), then a 12-bit counter.
 */
export function readSnowflake(text, epoch) {
  checkCommas(text)
  const clean = text.trim().replace(/[,_\s]/g, '')
  if (!/^\d{1,20}$/.test(clean) || BigInt(clean) >= 1n << 64n) {
    throw new ToolError(
      `“${text.trim()}” is not a Snowflake ID. It is a whole number of up to 19 digits, such as 175928847299117063.`,
    )
  }
  const id = BigInt(clean)
  return {
    ms: Number(id >> 22n) + epoch,
    high: Number((id >> 17n) & 31n),
    low: Number((id >> 12n) & 31n),
    sequence: Number(id & 4095n),
  }
}

/** Splits a MongoDB ObjectId: 4 bytes of Unix seconds, 5 random bytes, a 3-byte counter. */
export function readObjectId(text) {
  const [, hex] =
    /^(?:ObjectId\(\s*["']?)?([0-9a-fA-F]{24})(?:["']?\s*\))?$/.exec(text.trim()) ?? []
  if (!hex) {
    throw new ToolError(
      `“${text.trim()}” is not an ObjectId. It has 24 hex digits, such as 507f1f77bcf86cd799439011.`,
    )
  }
  return {
    seconds: parseInt(hex.slice(0, 8), 16),
    random: hex.slice(8, 18).toLowerCase(),
    counter: parseInt(hex.slice(18), 16),
  }
}
