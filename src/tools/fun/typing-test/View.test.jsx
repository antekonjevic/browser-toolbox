import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import TypingTest from './View.jsx'

const START = Date.parse('2026-01-31T13:30:00Z')
const pass = (ms) => act(() => vi.advanceTimersByTime(ms))
const box = () => screen.getByRole('textbox', { name: 'Type the words here' })
const type = (text) => fireEvent.change(box(), { target: { value: text } })
const shown = () => [...document.querySelectorAll('[data-word]')]
const words = () => shown().map((word) => word.textContent)
const states = () => shown().map((word) => word.dataset.word)
const time = () => document.querySelector('[data-output="time"]').textContent
const result = (id) => document.querySelector(`[data-output="${id}"]`)?.textContent

/** Renders the test and waits for its words, which are drawn after the page is there. */
async function open() {
  renderWithTheme(<TypingTest />)
  expect(box()).toBeDisabled()
  await act(() => vi.advanceTimersByTimeAsync(0))
  expect(words()).toHaveLength(30)
}

describe('TypingTest', () => {
  beforeEach(() => vi.useFakeTimers({ now: START }))
  afterEach(() => vi.useRealTimers())

  it('starts with the first key and scores when the time is up', async () => {
    await open()
    expect(time()).toBe('30 s left')
    expect(states()[0]).toBe('current')
    expect(result('wpm')).toBeUndefined()
    pass(5000)
    expect(time()).toBe('30 s left')

    const targets = words()
    type(targets[0].slice(0, 1))
    expect(screen.queryByRole('radiogroup', { name: 'Length of the test' })).toBeNull()
    pass(1000)
    expect(time()).toBe('29 s left')
    type(`${targets[0]} `)
    expect(box()).toHaveValue('')
    expect(states().slice(0, 3)).toEqual(['right', 'current', 'ahead'])
    type('zz')
    expect(states()[1]).toBe('slip')
    type('zz ')
    expect(states().slice(0, 3)).toEqual(['right', 'wrong', 'current'])
    type(`${targets[2]} `)
    type(targets[3].slice(0, 2))

    pass(28_900)
    expect(time()).toBe('1 s left')
    expect(result('wpm')).toBeUndefined()
    pass(100)
    expect(time()).toBe('Time is up')
    expect(box()).toBeDisabled()
    // Two right words with their spaces and two right letters, in half a minute.
    const credit = targets[0].length + targets[2].length + 2 + 2
    expect(result('wpm')).toBe(String(Math.round(credit / 5 / 0.5)))
    expect(result('correct')).toBe('2')
    expect(result('wrong')).toBe('1')
    expect(result('accuracy')).toMatch(/^\d+%$/)
    expect(Number(result('raw'))).toBeGreaterThanOrEqual(Number(result('wpm')))
  })

  it('turns the page of words, and takes a shorter test', async () => {
    await open()
    fireEvent.click(screen.getByText('15 s'))
    expect(time()).toBe('15 s left')
    const first = words()
    type(`${first.join(' ')} `)
    expect(words()).not.toEqual(first)
    expect(states()[0]).toBe('current')
    pass(15_000)
    expect(result('correct')).toBe('30')
    expect(result('accuracy')).toBe('100%')
  })

  it('ends early when every word is typed', async () => {
    await open()
    let all = []
    for (let page = 0; page < 10; page++) {
      all = [...all, ...words()]
      type(`${words().join(' ')}${page < 9 ? ' ' : ''}`)
      pass(1000)
    }
    expect(all).toHaveLength(300)
    expect(result('wpm')).toBeUndefined()
    type(`${all.at(-1)} `)
    expect(time()).toBe('Time is up')
    expect(result('correct')).toBe('300')
  })

  it('draws new words for a new test', async () => {
    await open()
    const first = words()
    type(`${first[0]} `)
    pass(30_000)
    expect(result('wpm')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'New test' }))
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(result('wpm')).toBeUndefined()
    expect(words()).not.toEqual(first)
    expect(time()).toBe('30 s left')
    expect(box()).toBeEnabled()
    expect(box()).toHaveFocus()
    expect(screen.getByRole('radiogroup', { name: 'Length of the test' })).toBeInTheDocument()
  })
})
