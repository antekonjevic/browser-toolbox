import { setImmediate } from 'node:timers'
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import TotpGenerator from './View.jsx'

// The secret and a moment of the test values in RFC 6238: second 59, at which
// the 8-digit code is 94287082 and its last six digits 287082.
const SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
const START = 59_000

const shown = (id) => document.querySelector(`[data-output="${id}"]`)
const type = (name, value) =>
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })
// The clock and the ticking are the test's; the rest of the timers stay real,
// so that the browser's own HMAC can finish.
const TIMERS = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date']
const start = () => vi.useFakeTimers({ now: START, toFake: TIMERS })
const turn = () => act(() => new Promise((resolve) => setImmediate(resolve)))
const holds = (check) => {
  try {
    check()
    return true
  } catch {
    return false
  }
}
/**
 * Lets time pass, and the codes that are being worked out arrive. How long the
 * browser's HMAC takes depends on the machine, so with a `check` it waits
 * until the page shows what the check expects, for five seconds at most.
 */
async function pass(ms, check) {
  await act(() => vi.advanceTimersByTimeAsync(ms))
  for (let turns = 0; turns < 10; turns++) await turn()
  if (!check) return
  const end = performance.now() + 5000
  while (!holds(check) && performance.now() < end) await turn()
  check()
}
const bar = () =>
  Number(shown('share').querySelector('[role="progressbar"]').getAttribute('aria-valuenow'))

describe('TotpGenerator', () => {
  afterEach(() => vi.useRealTimers())

  it('waits for a secret, then shows the code of this moment and counts down', async () => {
    start()
    renderWithTheme(<TotpGenerator />)
    await pass(0)
    expect(shown('code')).toHaveTextContent('—')
    expect(screen.getByRole('button', { name: 'Copy the code' })).toBeDisabled()

    type(/^Secret key/, SECRET)
    await pass(0, () => expect(shown('code')).toHaveTextContent('287082'))
    expect(shown('left')).toHaveTextContent('1 second')
    expect(shown('next')).toHaveTextContent('359152')
    expect(shown('settings')).toHaveTextContent('6 digits, SHA-1, a new code every 30 seconds')
    expect(bar()).toBeCloseTo(100 / 30)
    expect(screen.getByRole('button', { name: 'Copy the code' })).toBeEnabled()

    // The next period starts: the next code is the code now.
    await pass(1000, () => expect(shown('left')).toHaveTextContent('30 seconds'))
    expect(shown('code')).toHaveTextContent('359152')
    expect(bar()).toBe(100)
    await pass(10_000, () => expect(shown('left')).toHaveTextContent('20 seconds'))
    expect(shown('code')).toHaveTextContent('359152')
  })

  it('follows the settings', async () => {
    start()
    renderWithTheme(<TotpGenerator />)
    type(/^Secret key/, SECRET)
    fireEvent.click(screen.getByRole('radio', { name: '8' }))
    await pass(0, () => expect(shown('code')).toHaveTextContent('94287082'))
    type('New code every', '60')
    await pass(0, () =>
      expect(shown('settings')).toHaveTextContent('8 digits, SHA-1, a new code every 60 seconds'),
    )
    expect(shown('left')).toHaveTextContent('1 second')
  })

  it('says what is wrong with a secret, and shows no code then', async () => {
    start()
    renderWithTheme(<TotpGenerator />)
    type(/^Secret key/, SECRET)
    await pass(0)
    type(/^Secret key/, 'not a secret!')
    await pass(0, () =>
      expect(screen.getByText(/The secret is not valid Base32/)).toBeInTheDocument(),
    )
    expect(shown('code')).toHaveTextContent('—')
    expect(bar()).toBe(0)

    // A field that cannot be read stops the codes as well.
    type(/^Secret key/, SECRET)
    type('New code every', '0')
    await pass(0)
    expect(shown('code')).toHaveTextContent('—')
    expect(screen.queryByText(/The secret is not valid Base32/)).toBeNull()
  })
})
