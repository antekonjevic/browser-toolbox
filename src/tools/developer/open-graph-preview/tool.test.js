import { describe, expect, it } from 'vitest'
import { build, pictureAdvice } from './tool.js'

describe('open graph preview', () => {
  it('reads attributes in any quoting, and skips tags that say nothing about sharing', () => {
    const { tags } = build({
      html: `<meta charset=utf-8>
<meta itemscope property=og:title content='One &amp; two'>
<META NAME="Description" CONTENT="  Spaces around  ">
<meta property="og:image">
<link rel="stylesheet" href="/site.css">
<link rel=canonical>`,
    })
    expect(tags).toEqual([
      ['og:title', 'One & two'],
      ['description', 'Spaces around'],
    ])
  })

  it('names no site for an address that cannot be read', () => {
    const { card, x, problems } = build({
      html: '<meta property="og:title" content="T"><meta property="og:url" content="https://[">',
    })
    expect(card.site).toBeNull()
    expect(x.site).toBeNull()
    expect(problems).not.toContain('og:url must be a full address that starts with https://.')
  })

  it('leaves out what is inside comments and scripts', () => {
    const { tags } = build({
      html: `<!-- <meta property="og:title" content="Old"> -->
<script>document.write('<meta property="og:title" content="Written">')</script>
<title>
  Real
  title
</title>`,
    })
    expect(tags).toEqual([['<title>', 'Real title']])
  })
})

describe('pictureAdvice', () => {
  const good = { width: 1200, height: 630, bytes: 84000, type: 'image/jpeg' }
  const advice = (change) => pictureAdvice({ ...good, ...change })

  it('has nothing to say about a picture of the usual size and shape', () => {
    expect(pictureAdvice(good)).toEqual([])
    expect(advice({ width: 2400, height: 1260, type: 'image/png' })).toEqual([])
    // A few percent off the shape is not seen.
    expect(advice({ width: 1200, height: 600 })).toEqual([])
    expect(advice({ width: 1200, height: 660 })).toEqual([])
  })

  it('names the types that some sites leave out', () => {
    expect(advice({ type: 'image/svg+xml' })).toEqual([
      'This is an SVG picture. Facebook, LinkedIn and X show none: use PNG or JPEG.',
    ])
    expect(advice({ type: 'image/avif' })).toEqual([
      'Not every site shows a picture of the type image/avif. JPEG and PNG are shown everywhere.',
    ])
    for (const type of ['image/png', 'image/gif', 'image/webp'])
      expect(advice({ type })).toEqual([])
  })

  it('says when the file is too heavy', () => {
    expect(advice({ bytes: 5 * 1024 * 1024 })).toEqual([])
    expect(advice({ bytes: 6.5 * 1024 * 1024 })).toEqual([
      'The file is 6.5 MB. X shows no picture over 5 MB, and Facebook none over 8 MB.',
    ])
  })

  it('says how a small picture is treated', () => {
    expect(advice({ width: 191, height: 100 })).toEqual([
      'At 191 × 100 pixels the picture is below 200 × 200, the least Facebook accepts.',
    ])
    expect(advice({ width: 100, height: 400 })[0]).toMatch(/below 200 × 200/)
    expect(advice({ width: 573, height: 300 })).toEqual([
      'At 573 × 300 pixels the picture is below 600 × 315, so Facebook shows it as a small square beside the text.',
    ])
    expect(advice({ width: 400, height: 209 })[0]).toMatch(/below 600 × 315/)
    expect(advice({ width: 800, height: 419 })).toEqual([
      'At 800 × 419 pixels the picture is below the 1200 × 630 that sites ask for, and may look soft on sharp screens.',
    ])
    expect(advice({ width: 1150, height: 602 })).toHaveLength(1)
  })

  it('says how much of a picture of another shape is cut off', () => {
    expect(advice({ width: 1200, height: 1200 })).toEqual([
      'The large card is 1.91 wide for 1 high. This picture is taller than that, so about 48% of its height is cut off, half at the top and half at the bottom.',
    ])
    expect(advice({ width: 3000, height: 630 })).toEqual([
      'The large card is 1.91 wide for 1 high. This picture is wider than that, so about 60% of its width is cut off, half at each side.',
    ])
  })

  it('lists everything that is wrong at once', () => {
    expect(
      pictureAdvice({ width: 100, height: 100, bytes: 9 * 1024 * 1024, type: 'image/bmp' }),
    ).toHaveLength(4)
  })
})
