import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeWorkerClass } from '../../../../tests/fake-worker.js'
import { renderWithTheme } from '../../../../tests/render.jsx'
import RegexTester from './View.jsx'
import { build, examples } from './tool.js'

// jsdom has no workers: the work is done on the spot, through the same messages.
// One pattern stands for those that never finish.
const HANGS = '(a+)+$'
const Fake = fakeWorkerClass((values) =>
  values.pattern === HANGS ? new Promise(() => {}) : build(values),
)
beforeEach(() => {
  vi.stubGlobal('Worker', Fake)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const box = (name) => screen.getByRole('textbox', { name })
const shown = (id) => document.querySelector(`[data-output="${id}"]`)

describe('RegexTester', () => {
  it('shows the matches, their groups and the explanation of the example', async () => {
    renderWithTheme(<RegexTester />)
    expect(box('The pattern, piece by piece')).toHaveValue('')
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const [{ output }] = examples
    await vi.waitFor(() => expect(shown('matches')).toHaveTextContent('2'))
    expect(shown('groups')).toHaveTextContent('3')
    expect(shown('highlights').querySelectorAll('mark')).toHaveLength(2)
    expect(box('Match details')).toHaveValue(output.text)
    expect(box('The pattern, piece by piece')).toHaveValue(output.explanation)
  })

  it('says what is wrong with a pattern', async () => {
    renderWithTheme(<RegexTester />)
    await userEvent.type(box('Regular expression'), '(a')
    await userEvent.type(box('Text to test'), 'a')
    expect(await screen.findByText(/This regular expression is not valid/)).toBeInTheDocument()
  })

  it('stops a pattern that does not finish, and goes on with the next one', async () => {
    renderWithTheme(<RegexTester />)
    await userEvent.type(box('Text to test'), 'aaab')
    await userEvent.click(box('Regular expression'))
    await userEvent.paste(HANGS)
    const before = Fake.made.length
    expect(
      await screen.findByText(/stopped after 2 seconds/, undefined, { timeout: 4000 }),
    ).toBeInTheDocument()
    expect(Fake.made.at(-1).stopped).toBe(true)

    await userEvent.clear(box('Regular expression'))
    await userEvent.type(box('Regular expression'), 'a+')
    await vi.waitFor(() => expect(shown('matches')).toHaveTextContent('1'))
    expect(screen.queryByText(/stopped after 2 seconds/)).not.toBeInTheDocument()
    // The stopped worker was replaced by a new one.
    expect(Fake.made.length).toBe(before + 1)
  })
})
