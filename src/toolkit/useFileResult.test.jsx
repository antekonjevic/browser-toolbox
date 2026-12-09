import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToolError } from './tool-error.js'
import { useFileResult } from './useFileResult.js'

describe('useFileResult', () => {
  afterEach(() => vi.restoreAllMocks())

  it('gives what was read from the file', async () => {
    const { result } = renderHook(() => useFileResult(async (file) => file.name.toUpperCase()))
    expect(result.current).toMatchObject({ value: null, error: null })
    await act(() => result.current.load({ name: 'a.txt' }))
    expect(result.current).toMatchObject({ value: 'A.TXT', error: null })
  })

  it('shows why a file was refused, and clears the result before it', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { result } = renderHook(() =>
      useFileResult((file) => {
        if (file.name === 'bad') throw new ToolError('Not this one.')
        return file.name
      }),
    )
    await act(() => result.current.load({ name: 'good' }))
    await act(() => result.current.load({ name: 'bad' }))
    expect(result.current.value).toBeNull()
    expect(result.current.error.message).toBe('Not this one.')
    expect(consoleError).not.toHaveBeenCalled()
  })

  it('reports an unexpected error', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failure = new Error('disk on fire')
    const { result } = renderHook(() => useFileResult(() => Promise.reject(failure)))
    await act(() => result.current.load({ name: 'any' }))
    expect(result.current.error).toBe(failure)
    expect(consoleError).toHaveBeenCalledWith(failure)
  })

  it('keeps only the latest of several files read at once', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const waiting = {}
    const { result } = renderHook(() =>
      useFileResult(
        (file) =>
          new Promise((resolve, reject) => {
            waiting[file.name] = { resolve, reject }
          }),
      ),
    )
    let first, second, third
    act(() => {
      first = result.current.load({ name: 'first' })
      second = result.current.load({ name: 'second' })
      third = result.current.load({ name: 'third' })
    })
    await act(async () => {
      waiting.third.resolve('third')
      waiting.first.resolve('first')
      waiting.second.reject(new Error('stale'))
      await Promise.all([first, second, third])
    })
    expect(result.current).toMatchObject({ value: 'third', error: null })
    expect(consoleError).not.toHaveBeenCalled()
  })
})
