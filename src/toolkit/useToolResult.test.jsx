import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToolError } from './tool-error.js'
import { errorMessage, useToolResult } from './useToolResult.js'

/** A promise settled from outside, to control which run finishes first. */
function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('useToolResult', () => {
  afterEach(() => vi.restoreAllMocks())

  it('returns the result for the current key', async () => {
    const { result, rerender } = renderHook(
      ({ text }) => useToolResult(() => text.toUpperCase(), text),
      {
        initialProps: { text: 'a' },
      },
    )
    expect(result.current).toEqual({ value: undefined, error: null, key: null })
    await waitFor(() => expect(result.current).toEqual({ value: 'A', error: null, key: 'a' }))
    rerender({ text: 'b' })
    await waitFor(() => expect(result.current.value).toBe('B'))
  })

  it('reports a ToolError quietly and logs anything else', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failures = {
      input: new ToolError('Bad input.'),
      bug: new TypeError('a bug'),
      nothing: undefined,
    }
    const { result, rerender } = renderHook(
      ({ kind }) =>
        useToolResult(() => {
          throw failures[kind]
        }, kind),
      { initialProps: { kind: 'input' } },
    )
    await waitFor(() => expect(result.current.key).toBe('input'))
    expect(result.current.error.message).toBe('Bad input.')
    expect(log).not.toHaveBeenCalled()

    rerender({ kind: 'bug' })
    await waitFor(() => expect(result.current.key).toBe('bug'))
    expect(log).toHaveBeenCalledWith(failures.bug)

    rerender({ kind: 'nothing' })
    await waitFor(() => expect(result.current.key).toBe('nothing'))
    expect(log).toHaveBeenCalledTimes(2)
  })

  it('drops results and errors that arrive after a newer run started', async () => {
    const runs = { slow: deferred(), failing: deferred(), fast: deferred() }
    // Each run starts a moment after its render, so let it start before the next.
    const started = () => act(async () => {})
    const { result, rerender } = renderHook(
      ({ key }) => useToolResult(() => runs[key].promise, key),
      { initialProps: { key: 'slow' } },
    )
    await started()
    rerender({ key: 'failing' })
    await started()
    rerender({ key: 'fast' })
    runs.fast.resolve('fast result')
    await waitFor(() => expect(result.current.value).toBe('fast result'))

    runs.slow.resolve('slow result')
    runs.failing.reject(new ToolError('late'))
    await started()
    expect(result.current).toEqual({ value: 'fast result', error: null, key: 'fast' })
  })
})

describe('errorMessage', () => {
  it('shows a ToolError’s own message and hides anything else', () => {
    expect(errorMessage(new ToolError('Bad input.'))).toBe('Bad input.')
    expect(errorMessage(new TypeError('x'))).toBe(
      'Something went wrong in this tool. Please report it on GitHub.',
    )
    expect(errorMessage(undefined)).toMatch(/^Something went wrong/)
  })
})
