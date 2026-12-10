// What a mouse test has seen: clicks of each button, double clicks, the wheel.

/** The buttons a page can hear, by the number an event gives them. */
export const BUTTONS = [
  { id: 'left', name: 'Left', words: 'the left button' },
  { id: 'middle', name: 'Middle', words: 'the middle button' },
  { id: 'right', name: 'Right', words: 'the right button' },
  { id: 'back', name: 'Back', words: 'the back button' },
  { id: 'forward', name: 'Forward', words: 'the forward button' },
]

// Two presses of a button count as a double click when they are this close, in milliseconds.
const DOUBLE = 500
// No finger presses twice this fast: a switch that does is bouncing.
const BOUNCE = 40

/** A test before anything happened. */
export const START = {
  held: [],
  clicks: [0, 0, 0, 0, 0],
  // When each button went down last, in milliseconds.
  pressed: [null, null, null, null, null],
  doubles: 0,
  fastest: null,
  bounced: null,
  up: 0,
  down: 0,
  sideways: 0,
  pointer: null,
}

/** The test after a button went down: `button` as an event numbers it, `time` in milliseconds. */
export function buttonDown(test, { button, time }) {
  if (!BUTTONS[button]) return test
  const gap = test.pressed[button] === null ? Infinity : time - test.pressed[button]
  const double = gap <= DOUBLE
  const set = (list, value) => list.map((old, i) => (i === button ? value : old))
  return {
    ...test,
    held: test.held.includes(button) ? test.held : [...test.held, button],
    clicks: set(test.clicks, test.clicks[button] + 1),
    pressed: set(test.pressed, time),
    doubles: test.doubles + (double ? 1 : 0),
    fastest: double && (test.fastest === null || gap < test.fastest) ? gap : test.fastest,
    bounced: gap < BOUNCE ? { button, gap } : test.bounced,
  }
}

/** The test after a button came up. */
export const buttonUp = (test, { button }) => ({
  ...test,
  held: test.held.filter((other) => other !== button),
})

/** The test after the page lost the mouse: no button comes up there, so none is held any more. */
export const letGo = (test) => ({ ...test, held: [] })

/** The test after the wheel turned: `deltaY` is below 0 upward, `deltaX` is not 0 sideways. */
export function wheel(test, { deltaX, deltaY }) {
  return {
    ...test,
    up: test.up + (deltaY < 0 ? 1 : 0),
    down: test.down + (deltaY > 0 ? 1 : 0),
    sideways: test.sideways + (deltaX !== 0 ? 1 : 0),
  }
}

/** The test after a pointer of a kind (mouse, pen, touch) was seen. */
export const pointer = (test, kind) => (test.pointer === kind ? test : { ...test, pointer: kind })

export const outputs = [
  ...BUTTONS.map(({ id, name }) => ({ id, label: `${name} button` })),
  { id: 'doubles', label: 'Double clicks' },
  { id: 'fastest', label: 'Fastest double click' },
  { id: 'up', label: 'Wheel up' },
  { id: 'down', label: 'Wheel down' },
  { id: 'sideways', label: 'Wheel sideways' },
  { id: 'pointer', label: 'Pointer' },
  { id: 'verdict', label: 'So far', wide: true },
]

const list = (words) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`

function verdict(test) {
  const tried = test.clicks.some(Boolean) || test.up + test.down + test.sideways > 0
  if (!tried) return 'Click, double-click and turn the wheel inside the box.'
  // Back and forward are extras: only the three buttons and the wheel are asked for.
  const missing = [
    ...BUTTONS.slice(0, 3)
      .filter((_, i) => test.clicks[i] === 0)
      .map((button) => button.words),
    test.up === 0 && 'the wheel upward',
    test.down === 0 && 'the wheel downward',
  ].filter(Boolean)
  const parts = [
    missing.length === 0
      ? 'The three buttons and the wheel have all answered.'
      : `Still to try: ${list(missing)}.`,
  ]
  if (test.bounced) {
    const { button, gap } = test.bounced
    parts.push(
      `${BUTTONS[button].name} button: two clicks ${Math.round(gap)} ms apart, which is faster than a finger. If you clicked once, its switch is worn.`,
    )
  }
  return parts.join(' ')
}

/** What a test says: a value for each output. */
export function describe(test) {
  return {
    ...Object.fromEntries(BUTTONS.map(({ id }, i) => [id, test.clicks[i]])),
    doubles: test.doubles,
    fastest: test.fastest === null ? null : `${Math.round(test.fastest)} ms`,
    up: test.up,
    down: test.down,
    sideways: test.sideways,
    pointer: test.pointer === null ? null : test.pointer[0].toUpperCase() + test.pointer.slice(1),
    verdict: verdict(test),
  }
}

// Each example is a run of events, and what the test says after it.
export const examples = [
  {
    events: [],
    output: {
      left: 0,
      middle: 0,
      right: 0,
      back: 0,
      forward: 0,
      doubles: 0,
      fastest: null,
      up: 0,
      down: 0,
      sideways: 0,
      pointer: null,
      verdict: 'Click, double-click and turn the wheel inside the box.',
    },
  },
  {
    events: [
      ['pointer', 'mouse'],
      ['down', { button: 0, time: 1000 }],
      ['up', { button: 0 }],
      ['down', { button: 0, time: 1180 }],
      ['up', { button: 0 }],
    ],
    output: {
      left: 2,
      doubles: 1,
      fastest: '180 ms',
      pointer: 'Mouse',
      verdict:
        'Still to try: the middle button, the right button, the wheel upward and the wheel downward.',
    },
  },
  {
    // Two clicks that are too far apart to be a double click.
    events: [
      ['down', { button: 2, time: 1000 }],
      ['down', { button: 2, time: 1700 }],
      ['wheel', { deltaX: 0, deltaY: -100 }],
      ['wheel', { deltaX: 0, deltaY: 100 }],
      ['wheel', { deltaX: 0, deltaY: 100 }],
      ['wheel', { deltaX: 30, deltaY: 0 }],
    ],
    output: {
      right: 2,
      doubles: 0,
      fastest: null,
      up: 1,
      down: 2,
      sideways: 1,
      verdict: 'Still to try: the left button and the middle button.',
    },
  },
  {
    events: [
      ['down', { button: 0, time: 10 }],
      ['down', { button: 1, time: 20 }],
      ['down', { button: 2, time: 30 }],
      ['down', { button: 3, time: 40 }],
      ['down', { button: 4, time: 50 }],
      ['wheel', { deltaX: 0, deltaY: -1 }],
      ['wheel', { deltaX: 0, deltaY: 1 }],
      ['pointer', 'pen'],
      ['pointer', 'pen'],
    ],
    output: {
      left: 1,
      middle: 1,
      right: 1,
      back: 1,
      forward: 1,
      doubles: 0,
      pointer: 'Pen',
      verdict: 'The three buttons and the wheel have all answered.',
    },
  },
  {
    // A worn switch: one click that arrives as two.
    events: [
      ['down', { button: 0, time: 5000 }],
      ['up', { button: 0 }],
      ['down', { button: 0, time: 5012.4 }],
      ['down', { button: 0, time: 5300 }],
    ],
    output: {
      left: 3,
      doubles: 2,
      fastest: '12 ms',
      verdict:
        'Still to try: the middle button, the right button, the wheel upward and the wheel downward. Left button: two clicks 12 ms apart, which is faster than a finger. If you clicked once, its switch is worn.',
    },
  },
  {
    // A button that this test has no name for.
    events: [['down', { button: 7, time: 1 }]],
    output: { left: 0, verdict: 'Click, double-click and turn the wheel inside the box.' },
  },
  {
    events: [
      ['down', { button: 0, time: 10 }],
      ['down', { button: 1, time: 20 }],
      ['down', { button: 2, time: 30 }],
      ['wheel', { deltaX: 0, deltaY: -1 }],
    ],
    output: { verdict: 'Still to try: the wheel downward.' },
  },
  {
    events: [['wheel', { deltaX: 0, deltaY: 3 }]],
    output: {
      down: 1,
      verdict:
        'Still to try: the left button, the middle button, the right button and the wheel upward.',
    },
  },
]
