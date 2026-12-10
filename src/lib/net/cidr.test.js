import { describe, expect, it } from 'vitest'
import {
  addressKind,
  expandV6,
  formatAddress,
  formatCount,
  formatNetwork,
  formatV4,
  ipv6Groups,
  maskOf,
  needAddress,
  prefixOfMask,
  rangeToNetworks,
  readAddress,
  readNetwork,
  readNumber,
  readRange,
} from './cidr.js'

const v4 = (text) => readAddress(text).value
const v6 = (text) => readAddress(text).value
const toolError = expect.objectContaining({ name: 'ToolError' })

describe('reading addresses', () => {
  it('reads IPv4 and IPv6 as numbers', () => {
    expect(readAddress('192.0.2.1')).toEqual({ version: 4, value: 3221225985n })
    expect(readAddress(' 0.0.0.0 ')).toEqual({ version: 4, value: 0n })
    expect(readAddress('::1')).toEqual({ version: 6, value: 1n })
    expect(readAddress('2001:DB8::ff')).toEqual({
      version: 6,
      value: 0x20010db80000000000000000000000ffn,
    })
    expect(readAddress('::ffff:192.0.2.1')).toEqual({ version: 6, value: 0xffffc0000201n })
  })

  it.each([
    '256.1.1.1',
    '1.2.3',
    'example.com',
    '',
    '1::2::3',
    '1:2:3:4:5:6:7',
    '1:2:3:4:5:6:7:8:9',
    '1:2:3:4:5:6:7::8',
    '12345::',
    'g::1',
    '::ffff:300.1.1.1',
  ])('refuses "%s"', (text) => {
    expect(readAddress(text)).toBeNull()
  })

  it('gives the eight groups of an IPv6 address', () => {
    expect(ipv6Groups('2001:db8::1')).toEqual([0x2001, 0xdb8, 0, 0, 0, 0, 0, 1])
    expect(ipv6Groups('1:2:3:4:5:6:7:8')).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(ipv6Groups('::')).toEqual([0, 0, 0, 0, 0, 0, 0, 0])
    expect(ipv6Groups('64:ff9b::10.0.0.1')).toEqual([0x64, 0xff9b, 0, 0, 0, 0, 0xa00, 1])
  })

  it('asks for the version it needs', () => {
    expect(needAddress('10.0.0.1')).toEqual({ version: 4, value: 167772161n })
    expect(needAddress('10.0.0.1', 4).version).toBe(4)
    expect(() => needAddress('10.0.0.1', 6)).toThrow(toolError)
    expect(() => needAddress('::1', 4)).toThrow(toolError)
    expect(() => needAddress('nothing')).toThrow(toolError)
  })
})

describe('writing addresses', () => {
  it('writes both versions in their short forms', () => {
    expect(formatV4(3221225985n)).toBe('192.0.2.1')
    expect(formatAddress(4, 0xffffffffn)).toBe('255.255.255.255')
    expect(formatAddress(6, 1n)).toBe('::1')
    expect(formatAddress(6, v6('2001:0db8:0000:0000:0001:0000:0000:0001'))).toBe(
      '2001:db8::1:0:0:1',
    )
    expect(expandV6(v6('2001:db8::1'))).toBe('2001:0db8:0000:0000:0000:0000:0000:0001')
    expect(formatNetwork(4, v4('10.0.0.0'), 8)).toBe('10.0.0.0/8')
    expect(formatNetwork(6, v6('2001:db8::'), 32)).toBe('2001:db8::/32')
  })

  it('writes large counts with separators', () => {
    expect(formatCount(0n)).toBe('0')
    expect(formatCount(256n)).toBe('256')
    expect(formatCount(2n ** 64n)).toBe('18,446,744,073,709,551,616')
  })
})

describe('masks', () => {
  it('turns prefix lengths into masks and back', () => {
    expect(formatV4(maskOf(4, 24))).toBe('255.255.255.0')
    expect(maskOf(4, 0)).toBe(0n)
    expect(maskOf(4, 32)).toBe(0xffffffffn)
    expect(maskOf(6, 64)).toBe(0xffffffffffffffff0000000000000000n)
    for (let prefix = 0; prefix <= 32; prefix++)
      expect(prefixOfMask(maskOf(4, prefix))).toBe(prefix)
    expect(prefixOfMask(v4('255.0.255.0'))).toBeNull()
    expect(prefixOfMask(v4('0.255.255.255'))).toBeNull()
  })
})

describe('networks', () => {
  it('reads CIDR notation, a mask, and a lone address', () => {
    expect(readNetwork('192.168.1.10/24')).toEqual({
      version: 4,
      address: v4('192.168.1.10'),
      prefix: 24,
      mask: v4('255.255.255.0'),
      first: v4('192.168.1.0'),
      last: v4('192.168.1.255'),
      size: 256n,
    })
    expect(readNetwork('10.1.2.3 255.255.0.0')).toMatchObject({ prefix: 16, first: v4('10.1.0.0') })
    expect(readNetwork('10.1.2.3/255.255.255.252')).toMatchObject({ prefix: 30, size: 4n })
    expect(readNetwork('8.8.8.8')).toMatchObject({ prefix: 32, size: 1n })
    expect(readNetwork('2001:db8::1/64')).toMatchObject({
      version: 6,
      prefix: 64,
      first: v6('2001:db8::'),
      last: v6('2001:db8::ffff:ffff:ffff:ffff'),
      size: 2n ** 64n,
    })
    expect(readNetwork('::1')).toMatchObject({ version: 6, prefix: 128, size: 1n })
    expect(readNetwork('0.0.0.0/0').size).toBe(2n ** 32n)
  })

  it.each([
    ['10.0.0.0/33'],
    ['10.0.0.0/-1'],
    ['10.0.0.0/x'],
    ['10.0.0.0 255.0.255.0'],
    ['2001:db8::/129'],
    ['2001:db8:: 255.255.255.0'],
    ['2001:db8::/ffff::'],
    ['office'],
    [''],
  ])('refuses the network "%s"', (text) => {
    expect(() => readNetwork(text)).toThrow(toolError)
  })

  it('holds to the version it is asked for', () => {
    expect(readNetwork('10.0.0.0/8', 4).version).toBe(4)
    expect(() => readNetwork('10.0.0.0/8', 6)).toThrow(toolError)
    expect(() => readNetwork('2001:db8::/32', 4)).toThrow(toolError)
  })
})

describe('ranges', () => {
  it('reads two ends written in several ways', () => {
    const range = { version: 4, first: v4('192.0.2.1'), last: v4('192.0.2.20') }
    expect(readRange('192.0.2.1 - 192.0.2.20')).toEqual(range)
    expect(readRange('192.0.2.1-192.0.2.20')).toEqual(range)
    expect(readRange('192.0.2.1 to 192.0.2.20')).toEqual(range)
    expect(readRange('192.0.2.1 – 192.0.2.20')).toEqual(range)
    expect(readRange('192.0.2.1 192.0.2.20')).toEqual(range)
    expect(readRange('2001:db8::1 - 2001:db8::ff')).toEqual({
      version: 6,
      first: v6('2001:db8::1'),
      last: v6('2001:db8::ff'),
    })
  })

  it('reads a network or a lone address as a range', () => {
    expect(readRange('192.0.2.0/30')).toEqual({
      version: 4,
      first: v4('192.0.2.0'),
      last: v4('192.0.2.3'),
    })
    // With only a space between, an address and a mask are a network.
    expect(readRange('192.0.2.77 255.255.255.0')).toEqual({
      version: 4,
      first: v4('192.0.2.0'),
      last: v4('192.0.2.255'),
    })
    expect(readRange('192.0.2.7')).toEqual({
      version: 4,
      first: v4('192.0.2.7'),
      last: v4('192.0.2.7'),
    })
  })

  it.each([
    ['192.0.2.20 - 192.0.2.1', /ends before it starts/],
    ['192.0.2.1 - 2001:db8::1', /mixes an IPv4 and an IPv6/],
    ['192.0.2.1 - there', /./],
    ['', /./],
  ])('refuses the range "%s"', (text, message) => {
    expect(() => readRange(text)).toThrow(message)
  })

  it('holds a range to the version it is asked for', () => {
    expect(() => readRange('192.0.2.1 - 192.0.2.9', 6)).toThrow(toolError)
    expect(() => readRange('192.0.2.0/24', 6)).toThrow(toolError)
  })

  it('covers a range with the fewest networks', () => {
    const cover = (first, last) =>
      rangeToNetworks(4, v4(first), v4(last)).map(({ value, prefix }) =>
        formatNetwork(4, value, prefix),
      )
    expect(cover('192.0.2.0', '192.0.2.255')).toEqual(['192.0.2.0/24'])
    expect(cover('192.0.2.1', '192.0.2.1')).toEqual(['192.0.2.1/32'])
    expect(cover('192.0.2.1', '192.0.2.20')).toEqual([
      '192.0.2.1/32',
      '192.0.2.2/31',
      '192.0.2.4/30',
      '192.0.2.8/29',
      '192.0.2.16/30',
      '192.0.2.20/32',
    ])
    expect(cover('0.0.0.0', '255.255.255.255')).toEqual(['0.0.0.0/0'])
    expect(cover('10.0.0.0', '10.0.2.255')).toEqual(['10.0.0.0/23', '10.0.2.0/24'])
    expect(
      rangeToNetworks(6, v6('2001:db8::'), v6('2001:db8::1:ffff')).map(({ value, prefix }) =>
        formatNetwork(6, value, prefix),
      ),
    ).toEqual(['2001:db8::/111'])
    expect(rangeToNetworks(6, 0n, 2n ** 128n - 1n)).toEqual([{ value: 0n, prefix: 0 }])
  })
})

describe('what an address is for', () => {
  it.each([
    [4, '10.1.2.3', 'Private network (10.0.0.0/8)'],
    [4, '172.31.255.255', 'Private network (172.16.0.0/12)'],
    [4, '192.168.0.1', 'Private network (192.168.0.0/16)'],
    [4, '127.0.0.1', 'Loopback (127.0.0.0/8)'],
    [4, '169.254.1.1', 'Link-local (169.254.0.0/16)'],
    [4, '100.64.0.1', 'Shared address space for carrier-grade NAT (100.64.0.0/10)'],
    [4, '224.0.0.251', 'Multicast (224.0.0.0/4)'],
    [4, '255.255.255.255', 'Limited broadcast'],
    [4, '250.0.0.1', 'Reserved (240.0.0.0/4)'],
    [4, '8.8.8.8', 'Public'],
    [6, '::1', 'Loopback'],
    [6, '::', 'Unspecified address'],
    [6, 'fe80::1', 'Link-local (fe80::/10)'],
    [6, 'fd12:3456::1', 'Unique local address (fc00::/7)'],
    [6, '2001:db8::1', 'Documentation (2001:db8::/32)'],
    [6, '2606:4700::1111', 'Global unicast (public)'],
    [6, 'ff02::1', 'Multicast (ff00::/8)'],
    [6, '4000::1', 'Reserved'],
  ])('IPv%i %s is %s', (version, address, kind) => {
    expect(addressKind(version, readAddress(address).value)).toBe(kind)
  })
})

describe('addresses as one number', () => {
  it('reads decimal, hex and binary', () => {
    expect(readNumber('3221225985', 4)).toBe(3221225985n)
    expect(readNumber('3,221,225,985', 4)).toBe(3221225985n)
    expect(readNumber('0xC0000201', 4)).toBe(3221225985n)
    expect(readNumber('0b11000000 00000000 00000010 00000001', 4)).toBe(3221225985n)
    expect(readNumber('0', 6)).toBe(0n)
    expect(() => readNumber('3221225,985.5', 4)).toThrow(toolError)
    expect(() => readNumber('32212,25985', 4)).toThrow('A comma can only separate thousands')
    expect(readNumber('340282366920938463463374607431768211455', 6)).toBe(2n ** 128n - 1n)
  })

  it.each([
    ['4294967296', 4],
    ['-1', 4],
    ['1.5', 4],
    ['', 4],
    ['0x', 4],
    ['ten', 4],
    ['340282366920938463463374607431768211456', 6],
  ])('refuses %s for IPv%i', (text, version) => {
    expect(() => readNumber(text, version)).toThrow(toolError)
  })
})
