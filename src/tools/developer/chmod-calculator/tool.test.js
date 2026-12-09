import { describe, expect, it } from 'vitest'
import { describeMode, examples, invalid, readMode } from './tool.js'

describe('chmod calculator', () => {
  it.each(examples)('reads $input', ({ input, octal, listing, symbolic }) => {
    const described = describeMode(readMode(input))
    expect(described).toMatchObject({ octal, listing, symbolic })
    expect(described.command).toBe(`chmod ${octal} FILE`)
    // Every way of writing a mode reads back as the same mode.
    expect(readMode(described.listing)).toBe(readMode(input))
    expect(readMode(described.symbolic.replace(/ FILE$/, ''))).toBe(readMode(input))
  })

  it.each(invalid)('refuses "%s"', (input) => {
    expect(() => readMode(input)).toThrow(expect.objectContaining({ name: 'ToolError' }))
  })

  it('reads every mode back from each way of writing it', () => {
    for (let mode = 0; mode <= 0o7777; mode++) {
      const { octal, listing, symbolic } = describeMode(mode)
      expect(readMode(octal)).toBe(mode)
      expect(readMode(listing)).toBe(mode)
      expect(readMode(symbolic.slice(6, -5))).toBe(mode)
    }
  })

  it('says in words what a mode allows', () => {
    expect(describeMode(0o640).words).toEqual([
      'Owner: may read and write.',
      'Group: may read.',
      'Others: no access.',
    ])
    expect(describeMode(0o4755).words.at(-1)).toMatch(/setuid/)
    expect(describeMode(0o2775).words.at(-1)).toMatch(/setgid/)
    expect(describeMode(0o666).words.at(-1)).toMatch(/Anyone on the system/)
    // A shared directory with the sticky bit is open to all on purpose.
    expect(describeMode(0o1777).words.at(-1)).toMatch(/sticky bit/)
  })
})
