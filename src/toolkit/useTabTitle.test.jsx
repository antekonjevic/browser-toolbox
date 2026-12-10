import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useTabTitle } from './useTabTitle.js'

describe('useTabTitle', () => {
  beforeEach(() => {
    document.title = 'Countdown timer'
  })

  it('puts the text in front of the title and takes it away again', () => {
    const { rerender, unmount } = renderHook(({ text }) => useTabTitle(text), {
      initialProps: { text: '' },
    })
    expect(document.title).toBe('Countdown timer')
    rerender({ text: '04:59' })
    expect(document.title).toBe('04:59 | Countdown timer')
    rerender({ text: '04:58' })
    expect(document.title).toBe('04:58 | Countdown timer')
    rerender({ text: '' })
    expect(document.title).toBe('Countdown timer')
    rerender({ text: 'Time is up' })
    unmount()
    expect(document.title).toBe('Countdown timer')
  })

  it('leaves a title alone that the page has changed meanwhile', () => {
    const { unmount } = renderHook(() => useTabTitle('04:59'))
    document.title = 'Stopwatch'
    unmount()
    expect(document.title).toBe('Stopwatch')
  })
})
