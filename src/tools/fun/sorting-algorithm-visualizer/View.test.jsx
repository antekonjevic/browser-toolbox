import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import SortingAlgorithmVisualizer from './View.jsx'

const pass = (ms) => act(() => vi.advanceTimersByTime(ms))
const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const button = (name) => screen.getByRole('button', { name })
const bars = () => [...document.querySelectorAll('[data-output="bars"] > div')]
const row = () => bars().map((bar) => Number(bar.dataset.value))
const counts = () => document.querySelector('[data-output="counts"]').textContent
const status = () => document.querySelector('[data-output="status"]')
const sorted = (count) => Array.from({ length: count }, (_, i) => i + 1)
const slide = (name, key) => fireEvent.keyDown(screen.getByRole('slider', { name }), { key })

/** Renders the page and waits for its row, which is drawn after the page is there. */
async function open() {
  renderWithTheme(<SortingAlgorithmVisualizer />)
  expect(button('Play')).toBeDisabled()
  await act(() => vi.advanceTimersByTimeAsync(0))
  expect(bars()).toHaveLength(30)
}

describe('SortingAlgorithmVisualizer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('starts from a shuffled row and sorts it step by step', async () => {
    await open()
    expect(row().toSorted((a, b) => a - b)).toEqual(sorted(30))
    expect(row()).not.toEqual(sorted(30))
    expect(counts()).toMatch(/^Step 0 of \d+ · 0 comparisons · 0 writes$/)
    expect(status()).toHaveTextContent('Nothing has happened yet.')
    expect(button('Back to the start')).toBeDisabled()

    const before = row()
    press('Step')
    expect(counts()).toMatch(/^Step 1 of \d+ · 1 comparisons · 0 writes$/)
    expect(status()).toHaveTextContent('Compared positions 1 and 2.')
    expect(status()).toHaveAttribute('aria-live', 'polite')
    expect(bars().filter((bar) => bar.className.includes('compare'))).toHaveLength(2)
    expect(row()).toEqual(before)
    expect(button('Resume')).toBeEnabled()

    press('Back to the start')
    expect(counts()).toMatch(/^Step 0 of /)
    expect(bars().some((bar) => bar.className.includes('compare'))).toBe(false)
  })

  it('plays to the end, and can be paused on the way', async () => {
    await open()
    press('Play')
    expect(button('Step')).toBeDisabled()
    expect(status()).toHaveAttribute('aria-live', 'off')
    // Twenty steps a second.
    pass(1000)
    expect(counts()).toMatch(/^Step (19|20|21) of /)
    press('Pause')
    const paused = counts()
    pass(5000)
    expect(counts()).toBe(paused)

    for (let i = 0; i < 7; i++) slide('Speed', 'ArrowRight')
    expect(screen.getByText('320 steps a second')).toBeInTheDocument()
    press('Resume')
    pass(5000)
    expect(row()).toEqual(sorted(30))
    expect(status()).toHaveTextContent(/^Sorted with \d+ comparisons and \d+ writes\.$/)
    expect(screen.getByRole('img', { name: '30 bars, sorted' })).toHaveAttribute('data-sorted')
    expect(button('Play')).toBeDisabled()
    expect(button('Step')).toBeDisabled()
    const [, at, of] = counts().match(/^Step (\d+) of (\d+)/)
    expect(at).toBe(of)
  })

  it('starts over when the algorithm, the order or the size changes', async () => {
    await open()
    press('Step')
    press('Step')
    fireEvent.change(screen.getByRole('combobox', { name: 'Algorithm' }), {
      target: { value: 'merge' },
    })
    expect(counts()).toMatch(/^Step 0 of /)

    fireEvent.click(screen.getByText('Reversed'))
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(row()).toEqual(sorted(30).reverse())
    // Merge sort of 30 values: every value is written once on each level.
    press('Play')
    pass(60_000)
    expect(row()).toEqual(sorted(30))

    slide('Number of bars', 'ArrowRight')
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(bars()).toHaveLength(35)
    expect(screen.getByRole('img', { name: '35 bars, being sorted' })).toBeInTheDocument()
    expect(counts()).toMatch(/^Step 0 of /)
  })

  it('draws new values on request', async () => {
    await open()
    const first = row()
    press('Step')
    press('New values')
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(row()).not.toEqual(first)
    expect(counts()).toMatch(/^Step 0 of /)
  })
})
