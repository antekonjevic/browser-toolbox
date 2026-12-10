import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import View from './View.jsx'

const result = (id) => document.querySelector(`[data-output="${id}"]`)
const rows = () => [...document.querySelectorAll('[data-retry]')]
const cells = (row) => [...row.querySelectorAll('th, td')].map((cell) => cell.textContent)
const bar = (row, kind) => row.querySelector(`span[class*="${kind}"]`)
const milliseconds = (text) => {
  const [, amount, unit] = /^([\d.,]+) (ms|seconds?)/.exec(text)
  return Number(amount.replace(',', '')) * (unit === 'ms' ? 1 : 1000)
}

async function retype(name, text) {
  const field = screen.getByRole('textbox', { name })
  await userEvent.clear(field)
  if (text) await userEvent.type(field, text)
}

describe('exponential backoff visualizer', () => {
  it('lists fixed waits with a bar for each, to the scale of the longest', async () => {
    renderWithTheme(<View />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(result('total')).toHaveTextContent('25.5 seconds'))
    expect(result('capped')).toHaveTextContent('Never')
    expect(result('attempts')).toHaveTextContent('9')
    expect(screen.getByRole('table', { name: 'The wait before each retry' })).toBeInTheDocument()
    expect(rows()).toHaveLength(8)
    expect(cells(rows()[0])).toEqual(['1', '100 ms', '', '100 ms'])
    expect(cells(rows()[7])).toEqual(['8', '12.8 seconds', '', '25.5 seconds'])
    expect(bar(rows()[7], 'wait')).toHaveStyle({ width: '100%' })
    expect(bar(rows()[6], 'wait')).toHaveStyle({ width: '50%' })
    // Without jitter there is no range to show.
    expect(bar(rows()[0], 'span')).toBeNull()
    expect(screen.queryByText(/Dark bar/)).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Schedule' }).value.split('\n')[7]).toBe(
      'Retry 8: wait 12.8 seconds, 25.5 seconds in all',
    )
  })

  it('draws random waits inside their range, and anew on request', async () => {
    renderWithTheme(<View />)
    await vi.waitFor(() => expect(rows()).toHaveLength(8))
    expect(screen.getByText(/Dark bar: the wait drawn this time/)).toBeInTheDocument()
    expect(result('leastTotal')).toHaveTextContent('0 ms')
    expect(result('mostTotal')).toHaveTextContent('25.5 seconds')
    const waits = () => rows().map((row) => row.querySelector('td').firstChild.textContent)
    expect(rows()[3].querySelector('td span')).toHaveTextContent('0 ms to 800 ms')
    expect(milliseconds(waits()[3])).toBeLessThanOrEqual(800)
    expect(bar(rows()[7], 'span')).toHaveStyle({ left: '0%', width: '100%' })
    expect(bar(rows()[6], 'span')).toHaveStyle({ left: '0%', width: '50%' })
    const before = waits().join()
    await userEvent.click(screen.getByRole('button', { name: 'Draw again' }))
    await vi.waitFor(() => expect(waits().join()).not.toBe(before))
  })

  it('stops at the longest wait, and hides the multiplier it does not use', async () => {
    renderWithTheme(<View />)
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Randomness (jitter)' }), [
      'equal',
    ])
    await retype('Longest wait', '1000')
    await vi.waitFor(() => expect(result('capped')).toHaveTextContent('At retry 5'))
    expect(result('longest')).toHaveTextContent('1 second')
    expect(rows()[7].querySelector('td span')).toHaveTextContent('500 ms to 1 second')
    expect(bar(rows()[7], 'span')).toHaveStyle({ left: '50%', width: '50%' })

    await retype('Longest wait', '')
    await vi.waitFor(() => expect(result('capped')).toHaveTextContent('Never'))
    expect(screen.getByRole('textbox', { name: 'Multiply each time by' })).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Randomness (jitter)' }), [
      'decorrelated',
    ])
    await vi.waitFor(() =>
      expect(rows()[0].querySelector('td span')).toHaveTextContent('100 ms to 300 ms'),
    )
    expect(screen.queryByRole('textbox', { name: 'Multiply each time by' })).toBeNull()
  })
})
