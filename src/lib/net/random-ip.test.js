import { describe, expect, it } from 'vitest'
import { seededRandom } from '#lib/crypto/random.js'
import { formatV4, formatV6, isReservedV4, isReservedV6, randomV4, randomV6 } from './random-ip.js'

const v4 = (text) => text.split('.').reduce((sum, part) => sum * 256 + Number(part), 0)
/** A source that plays back the given byte sequences, then real-looking ones. */
const scripted = (...draws) => {
  const fallback = seededRandom(1)
  return {
    bytes: (n) => (draws.length > 0 ? Uint8Array.from(draws.shift()) : fallback.bytes(n)),
    int: (max) => (draws.length > 0 ? draws.shift() : fallback.int(max)),
  }
}

describe('IPv4', () => {
  it.each([
    '0.1.2.3',
    '10.0.0.1',
    '100.64.0.1',
    '100.127.255.255',
    '127.0.0.1',
    '169.254.1.1',
    '172.16.0.1',
    '172.31.255.255',
    '192.0.0.8',
    '192.0.2.1',
    '192.88.99.1',
    '192.168.1.1',
    '198.18.0.1',
    '198.19.255.255',
    '198.51.100.7',
    '203.0.113.9',
    '224.0.0.1',
    '239.255.255.255',
    '240.0.0.1',
    '255.255.255.255',
  ])('%s is reserved', (address) => {
    expect(isReservedV4(v4(address))).toBe(true)
  })

  it.each([
    '1.1.1.1',
    '8.8.8.8',
    '100.63.255.255',
    '100.128.0.0',
    '172.15.255.255',
    '172.32.0.0',
    '192.0.1.1',
    '198.17.255.255',
    '198.20.0.0',
    '223.255.255.255',
  ])('%s is public', (address) => {
    expect(isReservedV4(v4(address))).toBe(false)
  })

  it('writes dotted quads', () => {
    expect(formatV4(0xc0a80101)).toBe('192.168.1.1')
    expect(formatV4(0xffffffff)).toBe('255.255.255.255')
  })

  it('draws again when only public addresses are wanted', () => {
    expect(randomV4(scripted(v4('10.1.2.3'), v4('8.8.4.4')), true)).toBe('8.8.4.4')
    expect(randomV4(scripted(v4('10.1.2.3')), false)).toBe('10.1.2.3')
    const random = seededRandom(4)
    for (let i = 0; i < 500; i++) expect(isReservedV4(v4(randomV4(random, true)))).toBe(false)
  })
})

describe('IPv6', () => {
  // The examples of RFC 5952.
  it.each([
    [[0x2001, 0xdb8, 0, 0, 0, 0, 2, 1], '2001:db8::2:1'],
    [[0x2001, 0xdb8, 0, 1, 1, 1, 1, 1], '2001:db8:0:1:1:1:1:1'],
    [[0x2001, 0, 0, 0, 0, 0, 0, 1], '2001::1'],
    [[0x2001, 0xdb8, 0, 0, 1, 0, 0, 1], '2001:db8::1:0:0:1'],
    [[0, 0, 0, 0, 0, 0, 0, 0], '::'],
    [[0, 0, 0, 0, 0, 0, 0, 1], '::1'],
    [[0xfe80, 0, 0, 0, 0, 0, 0, 0], 'fe80::'],
    [[1, 2, 3, 4, 5, 6, 7, 0xabcd], '1:2:3:4:5:6:7:abcd'],
  ])('%j is written %s', (groups, text) => {
    expect(formatV6(groups)).toBe(text)
  })

  it.each([
    [[0x2001, 0x0000, 1, 1, 1, 1, 1, 1], true],
    [[0x2001, 0x01ff, 1, 1, 1, 1, 1, 1], true],
    [[0x2001, 0x0db8, 1, 1, 1, 1, 1, 1], true],
    [[0x2002, 0x1234, 1, 1, 1, 1, 1, 1], true],
    [[0x3fff, 0x0fff, 1, 1, 1, 1, 1, 1], true],
    [[0x2001, 0x4860, 1, 1, 1, 1, 1, 1], false],
    [[0x2a00, 0x1450, 1, 1, 1, 1, 1, 1], false],
    [[0x3fff, 0x1000, 1, 1, 1, 1, 1, 1], false],
  ])('%j reserved: %s', (groups, reserved) => {
    expect(isReservedV6(groups)).toBe(reserved)
  })

  it('makes any address, or a global unicast one', () => {
    const ones = new Array(16).fill(0xff)
    expect(randomV6(scripted(ones), false)).toBe('ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff')
    expect(randomV6(scripted(ones), true)).toBe('3fff:ffff:ffff:ffff:ffff:ffff:ffff:ffff')
    const documentation = [0x20, 0x01, 0x0d, 0xb8, ...new Array(12).fill(1)]
    const google = [0x2a, 0x00, 0x14, 0x50, ...new Array(12).fill(0)]
    expect(randomV6(scripted(documentation, google), true)).toBe('2a00:1450::')
    const random = seededRandom(2)
    for (let i = 0; i < 200; i++) expect(randomV6(random, true)).toMatch(/^[23][0-9a-f]{3}:/)
  })
})
