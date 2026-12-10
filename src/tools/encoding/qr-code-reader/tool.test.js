import { describe, expect, it } from 'vitest'
import { pixels, WEB_ADDRESS, WIFI } from './qr-fixture.js'
import { describeContent, readingSize, readQr } from './tool.js'

describe('readQr', () => {
  it('reads a code and says what it holds', () => {
    expect(readQr(pixels(WEB_ADDRESS))).toEqual({
      text: 'https://example.com/',
      kind: 'Web address',
      details: [],
    })
  })

  it('reads a light code on a dark background, and one that is not pure black and white', () => {
    expect(readQr(pixels(WEB_ADDRESS, { dark: 255, light: 0 })).text).toBe('https://example.com/')
    expect(readQr(pixels(WEB_ADDRESS, { dark: 60, light: 200, scale: 7 })).text).toBe(
      'https://example.com/',
    )
  })

  it('reads the parts of a Wi-Fi code', () => {
    expect(readQr(pixels(WIFI))).toEqual({
      text: 'WIFI:T:WPA;S:Cafe Guest;P:latte;;',
      kind: 'Wi-Fi network',
      details: [
        { label: 'Network name', value: 'Cafe Guest' },
        { label: 'Password', value: 'latte' },
        { label: 'Security', value: 'WPA' },
        { label: 'Hidden network', value: 'No' },
      ],
    })
  })

  it('says when a picture holds no code', () => {
    const blank = { data: new Uint8ClampedArray(100 * 100 * 4).fill(255), width: 100, height: 100 }
    expect(() => readQr(blank)).toThrow('No QR code was found in this image.')
    // Half a code is no code.
    const whole = pixels(WEB_ADDRESS)
    const half = {
      ...whole,
      height: whole.height / 2,
      data: whole.data.slice(0, whole.data.length / 2),
    }
    expect(() => readQr(half)).toThrow('No QR code was found in this image.')
  })
})

describe('describeContent', () => {
  it.each([
    ['http://example.com', 'Web address'],
    ['HTTPS://EXAMPLE.COM/A', 'Web address'],
    ['BEGIN:VCARD\nVERSION:3.0\nFN:Ada\nEND:VCARD', 'Contact card (vCard)'],
    ['MECARD:N:Lovelace,Ada;TEL:123;;', 'Contact card (MeCard)'],
    ['BEGIN:VEVENT\nSUMMARY:Party\nEND:VEVENT', 'Calendar event'],
    ['BEGIN:VCALENDAR\nEND:VCALENDAR', 'Calendar event'],
    ['mailto:ada@example.com', 'Email address'],
    ['tel:+15550100', 'Phone number'],
    ['SMSTO:+15550100:Hello', 'Text message'],
    ['sms:+15550100', 'Text message'],
    ['geo:45.8,15.97', 'Location'],
    [
      'otpauth://totp/Example:ada?secret=JBSWY3DPEHPK3PXP',
      'Sign-in secret for an authenticator app',
    ],
    ['Hello, world', 'Text'],
    ['example.com', 'Text'],
    ['', 'Text'],
  ])('%j is: %s', (text, kind) => {
    expect(describeContent(text)).toEqual({ kind, details: [] })
  })

  it('reads Wi-Fi fields in any order, with escaped characters', () => {
    expect(
      describeContent(String.raw`WIFI:S:My\;Net\\work\:5G;T:WPA2;P:p\"a\,ss;H:true;;`).details,
    ).toEqual([
      { label: 'Network name', value: 'My;Net\\work:5G' },
      { label: 'Password', value: 'p"a,ss' },
      { label: 'Security', value: 'WPA2' },
      { label: 'Hidden network', value: 'Yes' },
    ])
  })

  it('shows an open network as one without security or password', () => {
    expect(describeContent('wifi:t:nopass;s:Open;;').details).toEqual([
      { label: 'Network name', value: 'Open' },
      { label: 'Security', value: 'None' },
      { label: 'Hidden network', value: 'No' },
    ])
    expect(describeContent('WIFI:S:Bare;;').details[1]).toEqual({
      label: 'Security',
      value: 'None',
    })
    // Parts that are not a field are left out.
    expect(describeContent('WIFI:junk;:x;S:Ok;;').details[0]).toEqual({
      label: 'Network name',
      value: 'Ok',
    })
    expect(describeContent('WIFI:').details).toEqual([
      { label: 'Security', value: 'None' },
      { label: 'Hidden network', value: 'No' },
    ])
  })
})

describe('readingSize', () => {
  it('leaves a picture of a sensible size alone', () => {
    expect(readingSize(800, 600)).toEqual({ width: 800, height: 600, smooth: false })
    expect(readingSize(1600, 400)).toEqual({ width: 1600, height: 400, smooth: false })
  })

  it('shrinks a large photo', () => {
    expect(readingSize(4000, 3000)).toEqual({ width: 1600, height: 1200, smooth: true })
    expect(readingSize(3000, 4000)).toEqual({ width: 1200, height: 1600, smooth: true })
    expect(readingSize(10000, 1)).toEqual({ width: 1600, height: 1, smooth: true })
  })

  it('enlarges a small picture by a whole number, so that modules stay sharp', () => {
    expect(readingSize(33, 33)).toEqual({ width: 429, height: 429, smooth: false })
    expect(readingSize(200, 100)).toEqual({ width: 400, height: 200, smooth: false })
    expect(readingSize(399, 399)).toEqual({ width: 798, height: 798, smooth: false })
  })

  it('refuses a picture with no size', () => {
    expect(() => readingSize(0, 0)).toThrow('This image is empty.')
    expect(() => readingSize(NaN, 10)).toThrow('This image is empty.')
  })
})
