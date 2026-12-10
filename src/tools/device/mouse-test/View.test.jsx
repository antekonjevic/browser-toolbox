import { act, createEvent, fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import MouseTest from './View.jsx'

const area = () => document.querySelector('[data-capture]')
const shown = (id) => document.querySelector(`[data-output="${id}"]`)
const stateOf = (id) => document.querySelector(`[data-button="${id}"]`).dataset.state

/** Sends an event with a time of its own, and says whether the page kept it from its usual effect. */
function send(type, target, init, time) {
  // The testing library has no auxclick of its own.
  const event =
    createEvent[type]?.(target, init) ??
    new MouseEvent(type.toLowerCase(), { bubbles: true, cancelable: true, ...init })
  if (time !== undefined) Object.defineProperty(event, 'timeStamp', { value: time })
  return !fireEvent(target, event)
}

describe('MouseTest', () => {
  it('starts with nothing clicked', () => {
    renderWithTheme(<MouseTest />)
    expect(document.querySelectorAll('[data-state="new"]')).toHaveLength(5)
    expect(shown('left')).toHaveTextContent('0')
    expect(shown('fastest')).toHaveTextContent('—')
    expect(shown('verdict')).toHaveTextContent('Click, double-click and turn the wheel')
  })

  it('counts the clicks of each button and marks the one that is held', () => {
    renderWithTheme(<MouseTest />)
    expect(send('mouseDown', area(), { button: 0 }, 1000)).toBe(true)
    expect(stateOf('left')).toBe('held')
    fireEvent.mouseUp(window, { button: 0 })
    expect(stateOf('left')).toBe('seen')
    send('mouseDown', area(), { button: 0 }, 1150)
    send('mouseDown', area(), { button: 2 }, 1200)
    expect(shown('left')).toHaveTextContent('2')
    expect(shown('right')).toHaveTextContent('1')
    expect(shown('doubles')).toHaveTextContent('1')
    expect(shown('fastest')).toHaveTextContent('150 ms')
    expect(stateOf('right')).toBe('held')
    expect(stateOf('middle')).toBe('new')
    expect(shown('verdict')).toHaveTextContent(
      'Still to try: the middle button, the wheel upward and the wheel downward.',
    )
  })

  it('keeps the menu, the scrolling and the way back from happening in the box', () => {
    renderWithTheme(<MouseTest />)
    expect(send('contextMenu', area(), {})).toBe(true)
    expect(send('mouseDown', area(), { button: 1 }, 1)).toBe(true)
    expect(send('mouseUp', area(), { button: 3 })).toBe(true)
    expect(send('auxClick', area(), { button: 3 })).toBe(true)
    expect(send('wheel', area(), { deltaY: -120 })).toBe(true)
    send('wheel', area(), { deltaY: 120 })
    send('wheel', area(), { deltaX: 40 })
    expect(shown('up')).toHaveTextContent('1')
    expect(shown('down')).toHaveTextContent('1')
    expect(shown('sideways')).toHaveTextContent('1')
  })

  it('says what kind of pointer it is', () => {
    renderWithTheme(<MouseTest />)
    fireEvent.pointerMove(area(), { pointerType: 'pen' })
    expect(shown('pointer')).toHaveTextContent('Pen')
    fireEvent.pointerDown(area(), { pointerType: 'touch' })
    expect(shown('pointer')).toHaveTextContent('Touch')
    // A browser that does not say is taken to have a mouse.
    fireEvent.pointerMove(area(), {})
    expect(shown('pointer')).toHaveTextContent('Mouse')
  })

  it('lets the buttons go when the window loses the mouse, and starts again', () => {
    const { unmount } = renderWithTheme(<MouseTest />)
    send('mouseDown', area(), { button: 0 }, 1)
    act(() => window.dispatchEvent(new Event('blur')))
    expect(stateOf('left')).toBe('seen')
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }))
    expect(stateOf('left')).toBe('new')
    expect(shown('left')).toHaveTextContent('0')
    unmount()
    // Nothing listens any more.
    expect(() => fireEvent.mouseUp(window, { button: 0 })).not.toThrow()
  })
})
