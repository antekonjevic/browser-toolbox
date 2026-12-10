import { describe, expect, it } from 'vitest'
import { checkCommas } from './check-commas.js'
import { COMMA_RULE } from './grouping.js'

describe('checkCommas', () => {
  it('lets thousands pass and refuses any other comma, naming the text', () => {
    expect(() => checkCommas(' 1,234,567.5 ')).not.toThrow()
    expect(() => checkCommas('no number')).not.toThrow()
    expect(() => checkCommas(' 12,50 ')).toThrow(`\u{201c}12,50\u{201d}: ${COMMA_RULE}`)
    expect(() => checkCommas('12,50')).toThrow(expect.objectContaining({ name: 'ToolError' }))
  })
})
