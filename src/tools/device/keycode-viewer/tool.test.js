import { describe, expect, it } from 'vitest'
import { describeKey, examples, outputs } from './tool.js'

describe('keycode viewer', () => {
  it.each(examples)('describes $event.code', ({ event, mac, output, code }) => {
    const described = describeKey(event, mac)
    expect(described).toMatchObject(output)
    if (code) expect(described.text.split('\n')).toContain(code)
    for (const { id } of outputs) expect(described).toHaveProperty(id)
  })

  it('writes code that tests for the key and for the physical key', () => {
    const { text } = describeKey({ key: 'z', code: 'KeyY', keyCode: 90, ctrlKey: true })
    expect(text).toBe(
      [
        '// The character or name of the key, as the layout gives it:',
        "if (event.ctrlKey && event.key === 'z') {",
        '}',
        '',
        '// The physical key, whatever the layout:',
        "if (event.ctrlKey && event.code === 'KeyY') {",
        '}',
      ].join('\n'),
    )
  })
})
