import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import SpinTheWheel from './View.jsx'
import { pointedAt } from './tool.js'

const entries = () => screen.getByRole('textbox', { name: 'Entries (one per line)' })
const wheel = () => document.querySelector('[data-wheel]')
const winner = () => document.querySelector('[data-output="winner"]')
const spinButton = () => screen.getByRole('button', { name: /^Spin/ })
const pass = (ms) => act(() => vi.advanceTimersByTime(ms))
const type = (text) => fireEvent.change(entries(), { target: { value: text } })

describe('SpinTheWheel', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('turns to the winner and names it when the wheel has stopped', () => {
    renderWithTheme(<SpinTheWheel />)
    expect(screen.getByRole('img', { name: 'Wheel with 6 entries' })).toBeInTheDocument()
    expect(wheel().querySelectorAll('path')).toHaveLength(6)
    expect(wheel().style.transition).toBe('none')
    expect(winner()).toBeNull()

    fireEvent.click(spinButton())
    expect(spinButton()).toBeDisabled()
    expect(spinButton()).toHaveTextContent('Spinning…')
    expect(entries()).toBeDisabled()
    expect(wheel().style.transition).toContain('transform 4000ms')
    const rotation = Number(wheel().dataset.rotation)
    expect(parseFloat(wheel().style.transform.slice('rotate('.length))).toBeCloseTo(rotation, 2)
    pass(3999)
    expect(winner()).toBeNull()
    pass(1)
    const names = entries().value.split('\n')
    expect(winner()).toHaveTextContent(names[pointedAt(rotation, 6)])
    expect(spinButton()).toBeEnabled()
    expect(entries()).toBeEnabled()

    // The next spin goes on from where the wheel stands.
    fireEvent.click(spinButton())
    expect(winner()).toBeNull()
    expect(Number(wheel().dataset.rotation)).toBeGreaterThan(rotation + 5 * 360)
    pass(4000)
    expect(names).toContain(winner().textContent)
  })

  it('takes each winner off the wheel when asked to', () => {
    renderWithTheme(<SpinTheWheel />)
    type('Ann\nBen\nCy')
    fireEvent.click(screen.getByRole('switch', { name: /Take the winner off/ }))
    const left = ['Ann', 'Ben', 'Cy']
    for (const count of [2, 1]) {
      fireEvent.click(spinButton())
      pass(4000)
      left.splice(left.indexOf(winner().textContent), 1)
      expect(entries()).toHaveValue(left.join('\n'))
      expect(wheel().querySelectorAll('path')).toHaveLength(count)
      expect(wheel().dataset.rotation).toBe('0')
      expect(wheel().style.transition).toBe('none')
    }
    expect(screen.getByRole('img', { name: 'Wheel with 1 entry' })).toBeInTheDocument()
    fireEvent.click(spinButton())
    pass(4000)
    expect(winner()).toHaveTextContent(left[0])
    expect(entries()).toHaveValue('')
    expect(screen.getByText('Add at least one entry, one per line.')).toBeInTheDocument()
    expect(spinButton()).toBeDisabled()
    expect(wheel()).toBeNull()
  })

  it('does not spin a list that is too long', () => {
    renderWithTheme(<SpinTheWheel />)
    type(Array.from({ length: 61 }, (_, i) => `Guest ${i}`).join('\n'))
    expect(screen.getByText('A wheel takes up to 60 entries; the list has 61.')).toBeInTheDocument()
    expect(spinButton()).toBeDisabled()
  })

  it('stops at once for people who asked for less motion, and forgets a spin when it is closed', () => {
    const matchMedia = window.matchMedia
    // The list keeps its own methods; only its answer is changed.
    window.matchMedia = (query) =>
      Object.defineProperty(matchMedia.call(window, query), 'matches', {
        value: query.includes('reduce'),
      })
    const { unmount } = renderWithTheme(<SpinTheWheel />)
    fireEvent.click(spinButton())
    expect(wheel().style.transition).toBe('none')
    pass(0)
    expect(winner()).not.toBeNull()
    window.matchMedia = matchMedia

    fireEvent.click(spinButton())
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
