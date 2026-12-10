// The keys of a full keyboard by their place (event.code), and what a test
// has seen of them.

const key = (code, label = code, width = 1) => ({ code, label, width })
const gap = (width = 1) => ({ gap: width })
const letters = (text) => [...text].map((letter) => key(`Key${letter}`, letter))
const numbered = (prefix, from, to) =>
  Array.from({ length: to - from + 1 }, (_, i) => key(`${prefix}${from + i}`, `${from + i}`))
const pad = (code, label, width) => key(`Numpad${code}`, label ?? `${code}`, width)

/**
 * The keys as they lie on a keyboard with the US layout: blocks of rows, a
 * row being keys ({ code, label, width }) and gaps ({ gap }), with widths in
 * keys. The labels are those of the US layout; `code` is the same place on
 * every layout.
 */
export const BLOCKS = [
  {
    name: 'Main keys',
    rows: [
      [
        key('Escape', 'Esc'),
        gap(),
        ...numbered('F', 1, 4).map((k) => ({ ...k, label: k.code })),
        gap(0.5),
        ...numbered('F', 5, 8).map((k) => ({ ...k, label: k.code })),
        gap(0.5),
        ...numbered('F', 9, 12).map((k) => ({ ...k, label: k.code })),
      ],
      [
        key('Backquote', '`'),
        ...numbered('Digit', 1, 9),
        key('Digit0', '0'),
        key('Minus', '-'),
        key('Equal', '='),
        key('Backspace', 'Backspace', 2),
      ],
      [
        key('Tab', 'Tab', 1.5),
        ...letters('QWERTYUIOP'),
        key('BracketLeft', '['),
        key('BracketRight', ']'),
        key('Backslash', '\\', 1.5),
      ],
      [
        key('CapsLock', 'Caps', 1.75),
        ...letters('ASDFGHJKL'),
        key('Semicolon', ';'),
        key('Quote', "'"),
        key('Enter', 'Enter', 2.25),
      ],
      [
        key('ShiftLeft', 'Shift', 2.25),
        ...letters('ZXCVBNM'),
        key('Comma', ','),
        key('Period', '.'),
        key('Slash', '/'),
        key('ShiftRight', 'Shift', 2.75),
      ],
      [
        key('ControlLeft', 'Ctrl', 1.25),
        key('MetaLeft', 'Meta', 1.25),
        key('AltLeft', 'Alt', 1.25),
        key('Space', 'Space', 6.25),
        key('AltRight', 'Alt', 1.25),
        key('MetaRight', 'Meta', 1.25),
        key('ContextMenu', 'Menu', 1.25),
        key('ControlRight', 'Ctrl', 1.25),
      ],
    ],
  },
  {
    name: 'Navigation keys',
    rows: [
      [key('PrintScreen', 'PrtSc'), key('ScrollLock', 'ScrLk'), key('Pause')],
      [key('Insert', 'Ins'), key('Home'), key('PageUp', 'PgUp')],
      [key('Delete', 'Del'), key('End'), key('PageDown', 'PgDn')],
      [gap(3)],
      [gap(), key('ArrowUp', '\u{2191}'), gap()],
      [key('ArrowLeft', '\u{2190}'), key('ArrowDown', '\u{2193}'), key('ArrowRight', '\u{2192}')],
    ],
  },
  {
    name: 'Number pad',
    rows: [
      [gap(4)],
      [key('NumLock', 'Num'), pad('Divide', '/'), pad('Multiply', '*'), pad('Subtract', '-')],
      [pad(7), pad(8), pad(9), pad('Add', '+')],
      [pad(4), pad(5), pad(6), gap()],
      [pad(1), pad(2), pad(3), pad('Enter', 'Enter')],
      [pad(0, '0', 2), pad('Decimal', '.'), gap()],
    ],
  },
]

/** The code of every key that is drawn. */
export const KNOWN = BLOCKS.flatMap((block) => block.rows.flat())
  .filter((item) => item.code)
  .map((item) => item.code)

/** A test before any key: the keys held now, all that were seen, the most held at once, the last. */
export const START = { held: [], seen: [], most: 0, last: null }

const withCode = (list, code) => (list.includes(code) ? list : [...list, code])
// A keyboard on the screen, and some keys, give no place.
const placeOf = (event) => event.code || 'Unidentified'

/** The test after a key went down. */
export function keyDown(test, event) {
  const code = placeOf(event)
  const held = withCode(test.held, code)
  return {
    held,
    seen: withCode(test.seen, code),
    most: Math.max(test.most, held.length),
    last: { code, key: event.key },
  }
}

/** The test after a key came up. A key that tells of nothing else, as Print Screen does on Windows, counts as pressed. */
export function keyUp(test, event) {
  const code = placeOf(event)
  const pressed = test.held.includes(code)
  return {
    ...test,
    held: test.held.filter((other) => other !== code),
    seen: withCode(test.seen, code),
    last: pressed ? test.last : { code, key: event.key },
  }
}

/** The test after the page lost the keyboard: no key comes up there, so none is held any more. */
export const letGo = (test) => ({ ...test, held: [] })

export const outputs = [
  { id: 'key', label: 'Last key (event.key)' },
  { id: 'code', label: 'Its place (event.code)' },
  { id: 'held', label: 'Held down now' },
  { id: 'most', label: 'Most held at once' },
  { id: 'tested', label: 'Keys tested' },
]

/** What a test says: a value for each output, and as `text` the keys that are still to be pressed. */
export function describe({ held, seen, most, last }) {
  const missing = KNOWN.filter((code) => !seen.includes(code))
  const others = seen.filter((code) => !KNOWN.includes(code))
  const lines = [
    missing.length === 0
      ? 'Every key that is drawn has been pressed.'
      : `Not pressed yet (${missing.length}): ${missing.join(', ')}`,
  ]
  if (others.length > 0) lines.push(`Other keys pressed: ${others.join(', ')}`)
  return {
    // A space would not show on its own.
    key: last === null ? null : last.key === ' ' ? '" " (a space)' : last.key || null,
    code: last?.code ?? null,
    held: held.length,
    most,
    tested: `${KNOWN.length - missing.length} of ${KNOWN.length}`,
    text: lines.join('\n\n'),
  }
}

const A = { code: 'KeyA', key: 'a' }
const SHIFT = { code: 'ShiftLeft', key: 'Shift' }

// Each example is a run of events, and what the test says after it.
export const examples = [
  {
    events: [['down', A]],
    output: { key: 'a', code: 'KeyA', held: 1, most: 1, tested: '1 of 104' },
  },
  {
    events: [
      ['down', SHIFT],
      ['down', A],
      ['down', A],
      ['up', A],
    ],
    output: { key: 'a', code: 'KeyA', held: 1, most: 2, tested: '2 of 104' },
  },
  {
    events: [
      ['down', { code: 'Space', key: ' ' }],
      ['up', { code: 'Space', key: ' ' }],
    ],
    output: { key: '" " (a space)', code: 'Space', held: 0, most: 1 },
  },
  {
    // Print Screen on Windows: no key down, only a key up.
    events: [
      ['down', A],
      ['up', { code: 'PrintScreen', key: 'PrintScreen' }],
    ],
    output: { key: 'PrintScreen', code: 'PrintScreen', held: 1, tested: '2 of 104' },
  },
  {
    // A key that the drawing does not have, and one without a place.
    events: [
      ['down', { code: 'IntlBackslash', key: '<' }],
      ['down', { code: '', key: 'Unidentified' }],
      ['blur'],
    ],
    output: { key: 'Unidentified', code: 'Unidentified', held: 0, most: 2, tested: '0 of 104' },
    text: 'Other keys pressed: IntlBackslash, Unidentified',
  },
  {
    events: [['down', { code: 'KeyQ' }]],
    output: { key: null, code: 'KeyQ' },
  },
  { events: [], output: { key: null, code: null, held: 0, most: 0, tested: '0 of 104' } },
]
