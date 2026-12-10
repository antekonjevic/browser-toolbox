// What a keydown event says about the key that was pressed.

const LOCATIONS = ['Standard', 'Left', 'Right', 'Numpad']
// [the property of the event, its name on a PC keyboard, its name on a Mac]
const MODIFIERS = [
  ['ctrlKey', 'Ctrl', 'Control'],
  ['altKey', 'Alt', 'Option'],
  ['shiftKey', 'Shift', 'Shift'],
  ['metaKey', 'Meta', 'Command'],
]
// Keys that are modifiers themselves: holding one is not "a modifier plus a key".
const OWN = { Control: 'ctrlKey', Alt: 'altKey', Shift: 'shiftKey', Meta: 'metaKey' }

const quote = (text) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

/**
 * The values of a keydown event, ready to show, and the code that tests for
 * the same key. `mac` picks the Mac names of the modifier keys.
 */
export function describeKey(event, mac = false) {
  const held = MODIFIERS.filter(([property]) => event[property] && OWN[event.key] !== property)
  const conditions = held.map(([property]) => `event.${property}`)
  const key = event.key ?? ''
  return {
    // A space would not show on its own.
    key: key === ' ' ? '" " (a space)' : key === '' ? null : key,
    code: event.code || null,
    keyCode: event.keyCode ?? null,
    location: `${event.location ?? 0} (${LOCATIONS[event.location] ?? 'Standard'})`,
    modifiers: held.length === 0 ? null : held.map((names) => names[mac ? 2 : 1]).join(' + '),
    repeat: event.repeat ? 'Yes: the key is held down' : 'No',
    text: [
      `// The character or name of the key, as the layout gives it:`,
      `if (${[...conditions, `event.key === ${quote(key)}`].join(' && ')}) {`,
      '}',
      '',
      `// The physical key, whatever the layout:`,
      `if (${[...conditions, `event.code === ${quote(event.code ?? '')}`].join(' && ')}) {`,
      '}',
    ].join('\n'),
  }
}

export const outputs = [
  { id: 'key', label: 'event.key' },
  { id: 'code', label: 'event.code' },
  { id: 'keyCode', label: 'event.keyCode (old)' },
  { id: 'location', label: 'event.location' },
  { id: 'modifiers', label: 'Modifiers held' },
  { id: 'repeat', label: 'event.repeat' },
]

export const examples = [
  {
    event: { key: 'a', code: 'KeyA', keyCode: 65, location: 0 },
    output: {
      key: 'a',
      code: 'KeyA',
      keyCode: 65,
      location: '0 (Standard)',
      modifiers: null,
      repeat: 'No',
    },
  },
  {
    event: { key: 'S', code: 'KeyS', keyCode: 83, location: 0, ctrlKey: true, shiftKey: true },
    output: { key: 'S', modifiers: 'Ctrl + Shift' },
    code: "if (event.ctrlKey && event.shiftKey && event.key === 'S') {",
  },
  {
    event: { key: ' ', code: 'Space', keyCode: 32, location: 0, repeat: true },
    output: { key: '" " (a space)', repeat: 'Yes: the key is held down' },
    code: "if (event.key === ' ') {",
  },
  {
    event: { key: 'Shift', code: 'ShiftRight', keyCode: 16, location: 2, shiftKey: true },
    output: { key: 'Shift', location: '2 (Right)', modifiers: null },
  },
  {
    event: { key: 'k', code: 'KeyK', keyCode: 75, location: 0, metaKey: true, altKey: true },
    mac: true,
    output: { modifiers: 'Option + Command' },
  },
  {
    event: { key: "'", code: 'Quote', keyCode: 222, location: 0 },
    output: { key: "'" },
    code: "if (event.key === '\\'') {",
  },
  {
    event: { key: '\\', code: 'Backslash', keyCode: 220 },
    output: { location: '0 (Standard)' },
    code: "if (event.key === '\\\\') {",
  },
  {
    event: { key: 'Enter', code: 'NumpadEnter', keyCode: 13, location: 3 },
    output: { location: '3 (Numpad)' },
    code: "if (event.code === 'NumpadEnter') {",
  },
  // An on-screen keyboard that says nothing about the key.
  {
    event: { key: 'Unidentified', code: '', keyCode: 229, location: 0 },
    output: { key: 'Unidentified', code: null, keyCode: 229 },
  },
  { event: {}, output: { key: null, code: null, keyCode: null, location: '0 (Standard)' } },
]
