import { describe, expect, it } from 'vitest'
import { isTrackingParam, stripTracking } from './tracking-params.js'

describe('isTrackingParam', () => {
  it.each([
    'utm_source',
    'UTM_Campaign',
    'utm_id',
    'fbclid',
    'gclid',
    'msclkid',
    'mc_eid',
    '_hsenc',
    '__hstc',
    'hsCtaTracking',
    'pk_campaign',
    'mtm_kwd',
    'vero_id',
    'srsltid',
  ])('%s is for tracking', (name) => {
    expect(isTrackingParam(name)).toBe(true)
  })

  it.each(['id', 'q', 'page', 'ref', 'source', 'utm', 'gclid2', 'si', 'hs', ''])(
    '%j is not',
    (name) => {
      expect(isTrackingParam(name)).toBe(false)
    },
  )
})

describe('stripTracking', () => {
  it.each([
    ['utm_source=mail&id=7&utm_medium=email', 'id=7'],
    ['id=7&fbclid=AbC-123', 'id=7'],
    ['gclid=x', ''],
    ['', ''],
    ['q=a+b&lang=%C3%A9&&flag', 'q=a+b&lang=%C3%A9&flag'],
    ['utm%5Fsource=x&a=1', 'a=1'],
    ['%E0%A4%A=1&utm_term', '%E0%A4%A=1'],
    ['a=utm_source=x', 'a=utm_source=x'],
  ])('%j becomes %j', (query, kept) => {
    expect(stripTracking(query)).toBe(kept)
  })
})
