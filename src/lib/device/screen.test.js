import { describe, expect, it } from 'vitest'
import {
  BREAKPOINTS,
  aspectRatio,
  breakpointAt,
  physicalPixels,
  readWindow,
  size,
  tidy,
} from './screen.js'

describe('readWindow', () => {
  const win = {
    screen: { width: 1920, height: 1080, availWidth: 1920, availHeight: 1040, colorDepth: 24 },
    document: { documentElement: { clientWidth: 1265, clientHeight: 720 } },
    devicePixelRatio: 2,
    innerWidth: 1280,
    innerHeight: 720,
    outerWidth: 1280,
    outerHeight: 800,
    visualViewport: { scale: 1.5 },
  }

  it('gathers the numbers of a window', () => {
    expect(readWindow(win)).toEqual({
      screenWidth: 1920,
      screenHeight: 1080,
      availWidth: 1920,
      availHeight: 1040,
      colorDepth: 24,
      ratio: 2,
      innerWidth: 1280,
      innerHeight: 720,
      clientWidth: 1265,
      clientHeight: 720,
      outerWidth: 1280,
      outerHeight: 800,
      pinch: 1.5,
    })
  })

  it('takes a ratio of 1 and no pinch where a browser does not say', () => {
    const old = { ...win, devicePixelRatio: undefined, visualViewport: undefined }
    expect(readWindow(old)).toMatchObject({ ratio: 1, pinch: 1 })
  })
})

describe('size and tidy', () => {
  it('write numbers plainly', () => {
    expect(size(1920, 1080)).toBe('1920 × 1080')
    expect(tidy(1.25)).toBe('1.25')
    expect(tidy(2)).toBe('2')
    expect(tidy(2.6250001)).toBe('2.625')
    expect(tidy(1.7777, 2)).toBe('1.78')
  })
})

describe('physicalPixels', () => {
  it('multiplies by the pixel ratio and names the usual resolutions', () => {
    expect(physicalPixels(1920, 1080, 1)).toEqual({
      width: 1920,
      height: 1080,
      name: 'Full HD (1080p)',
    })
    expect(physicalPixels(1920, 1080, 2)).toEqual({
      width: 3840,
      height: 2160,
      name: '4K UHD (2160p)',
    })
    expect(physicalPixels(1536, 864, 1.25).name).toBe('Full HD (1080p)')
  })

  it('takes a size the system has rounded for the resolution it comes from', () => {
    // 2560 × 1440 at 150%: the browser says 1707 × 960.
    expect(physicalPixels(1707, 960, 1.5)).toEqual({
      width: 2560,
      height: 1440,
      name: 'QHD (1440p)',
    })
  })

  it('keeps an upright screen upright', () => {
    expect(physicalPixels(1080, 1920, 1)).toEqual({
      width: 1080,
      height: 1920,
      name: 'Full HD (1080p)',
    })
    expect(physicalPixels(390, 844, 3)).toEqual({ width: 1170, height: 2532, name: null })
  })

  it('rounds a resolution that has no name', () => {
    expect(physicalPixels(1512, 982, 2)).toEqual({ width: 3024, height: 1964, name: null })
    expect(physicalPixels(1001, 701, 1.5)).toEqual({ width: 1502, height: 1052, name: null })
  })
})

describe('aspectRatio', () => {
  it('says the usual shapes the usual way', () => {
    expect(aspectRatio(1920, 1080)).toBe('16:9')
    expect(aspectRatio(2560, 1600)).toBe('16:10')
    expect(aspectRatio(1024, 768)).toBe('4:3')
    expect(aspectRatio(1280, 1024)).toBe('5:4')
    expect(aspectRatio(1000, 400)).toBe('5:2')
    expect(aspectRatio(2340, 1080)).toBe('19.5:9')
    expect(aspectRatio(500, 500)).toBe('1:1')
  })

  it('turns an upright shape round', () => {
    expect(aspectRatio(1080, 1920)).toBe('9:16')
    expect(aspectRatio(390, 844)).toBe('about 9:19.5')
  })

  it('names the nearest usual shape, or gives a number', () => {
    expect(aspectRatio(1366, 768)).toBe('about 16:9')
    expect(aspectRatio(1280, 691)).toBe('1.85:1')
    expect(aspectRatio(691, 1280)).toBe('1:1.85')
    expect(aspectRatio(3440, 1440)).toBe('about 21:9')
    expect(aspectRatio(1000.5, 541)).toBe('1.85:1')
  })
})

describe('breakpointAt', () => {
  it('names the largest breakpoint that a width has reached', () => {
    expect(breakpointAt(1280, BREAKPOINTS.bootstrap)).toBe('xl (1200 px and up)')
    expect(breakpointAt(1280, BREAKPOINTS.tailwind)).toBe('xl (1280 px and up)')
    expect(breakpointAt(1279, BREAKPOINTS.tailwind)).toBe('lg (1024 px and up)')
    expect(breakpointAt(3000, BREAKPOINTS.tailwind)).toBe('2xl (1536 px and up)')
    expect(breakpointAt(576, BREAKPOINTS.bootstrap)).toBe('sm (576 px and up)')
  })

  it('says when a width is below the first', () => {
    expect(breakpointAt(390, BREAKPOINTS.bootstrap)).toBe('below sm (under 576 px)')
    expect(breakpointAt(390, BREAKPOINTS.tailwind)).toBe('below sm (under 640 px)')
  })
})
