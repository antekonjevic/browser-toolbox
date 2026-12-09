import { describe, expect, it } from 'vitest'
import { isAddressOrRange, isDomain, isIpv6, parseIpv4 } from './ip.js'

describe('parseIpv4', () => {
  it('reads dotted quads', () => {
    expect(parseIpv4('192.168.1.1')).toEqual([192, 168, 1, 1])
    expect(parseIpv4('0.0.0.0')).toEqual([0, 0, 0, 0])
    expect(parseIpv4('255.255.255.255')).toEqual([255, 255, 255, 255])
  })

  it.each(['256.1.1.1', '1.2.3', '1.2.3.4.5', '01.2.3.4', '1.2.3.x', '', '1..2.3', ' 1.2.3.4'])(
    'refuses %j',
    (text) => {
      expect(parseIpv4(text)).toBeNull()
    },
  )
})

describe('isIpv6', () => {
  it.each([
    '::',
    '::1',
    '2001:db8::1',
    'fe80::1:2:3:4',
    '1:2:3:4:5:6:7:8',
    '::ffff:192.0.2.1',
    '2001:DB8::',
  ])('accepts %s', (text) => {
    expect(isIpv6(text)).toBe(true)
  })

  it.each([
    '',
    '1.2.3.4',
    '2001:db8',
    '1:2:3:4:5:6:7:8:9',
    '2001::db8::1',
    'g::1',
    '::1]/x',
    '12345::',
  ])('refuses %j', (text) => {
    expect(isIpv6(text)).toBe(false)
  })
})

describe('isAddressOrRange', () => {
  it('accepts an address or a CIDR range of the right version', () => {
    expect(isAddressOrRange('203.0.113.5', 4)).toBe(true)
    expect(isAddressOrRange('203.0.113.0/24', 4)).toBe(true)
    expect(isAddressOrRange('0.0.0.0/0', 4)).toBe(true)
    expect(isAddressOrRange('2001:db8::/32', 6)).toBe(true)
    expect(isAddressOrRange('2001:db8::1', 6)).toBe(true)
    expect(isAddressOrRange('2001:db8::/128', 6)).toBe(true)
  })

  it('refuses the rest', () => {
    expect(isAddressOrRange('203.0.113.0/33', 4)).toBe(false)
    expect(isAddressOrRange('203.0.113.0/', 4)).toBe(false)
    expect(isAddressOrRange('203.0.113.0/24/1', 4)).toBe(false)
    expect(isAddressOrRange('203.0.113.0/2x', 4)).toBe(false)
    expect(isAddressOrRange('2001:db8::/129', 6)).toBe(false)
    expect(isAddressOrRange('2001:db8::1', 4)).toBe(false)
    expect(isAddressOrRange('203.0.113.5', 6)).toBe(false)
    expect(isAddressOrRange('example.com', 4)).toBe(false)
  })
})

describe('isDomain', () => {
  it.each([
    'example.com',
    '_spf.google.com',
    'mail.sub.example.co.uk',
    'xn--bcher-kva.example',
    'a-b.example.org',
  ])('accepts %s', (text) => {
    expect(isDomain(text)).toBe(true)
  })

  it.each([
    '',
    'localhost',
    'example',
    '-a.example.com',
    'a-.example.com',
    'exa mple.com',
    'example.c',
    'https://example.com',
    '1.2.3.4',
    `${'a'.repeat(250)}.com`,
  ])('refuses %j', (text) => {
    expect(isDomain(text)).toBe(false)
  })
})
