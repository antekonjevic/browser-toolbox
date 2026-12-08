import { describe, expect, it } from 'vitest'
import { SAMPLE, diffEnv, envReport } from './tool.js'

describe('diffEnv', () => {
  it('sorts keys into only-first, only-second, different and same', () => {
    expect(diffEnv(...SAMPLE)).toEqual({
      onlyLeft: ['DEBUG', 'SENTRY_DSN'],
      onlyRight: ['API_KEY'],
      changed: [{ key: 'PORT', before: '3000', after: '8080' }],
      same: ['DATABASE_URL'],
    })
  })

  it('uses the last value of a repeated key', () => {
    expect(diffEnv('A=1\nA=2', 'A=2').same).toEqual(['A'])
  })

  it('names the file and line of an error', () => {
    expect(() => diffEnv('A=1', 'B')).toThrow(
      'Second file, line 1: there is no = between a name and a value.',
    )
    expect(() => diffEnv('X\nY', 'A=1')).toThrow(/^First file, line 1: .* \(and 1 more\)$/)
  })
})

describe('envReport', () => {
  it('lists differences, with values only when asked', () => {
    const diff = diffEnv(...SAMPLE)
    expect(envReport(diff)).toBe(
      '1 the same, 1 different, 2 only in the first file, 1 only in the second.\n\n' +
        'Only in the first file (2):\n  DEBUG\n  SENTRY_DSN\n\n' +
        'Only in the second file (1):\n  API_KEY\n\n' +
        'Different values (1):\n  PORT',
    )
    expect(envReport(diff, { showValues: true })).toContain('  PORT: "3000" → "8080"')
  })

  it('says when the files match', () => {
    expect(envReport(diffEnv('A=1', 'A=1'))).toBe(
      'The files match: 1 key, all with the same values.',
    )
    expect(envReport(diffEnv('A=1\nB=2', 'B=2\nA=1'))).toBe(
      'The files match: 2 keys, all with the same values.',
    )
  })
})
