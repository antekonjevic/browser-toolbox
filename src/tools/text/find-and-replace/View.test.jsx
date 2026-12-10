import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeWorkerClass } from '../../../../tests/fake-worker.js'
import { renderWithTheme } from '../../../../tests/render.jsx'
import FindAndReplace from './View.jsx'
import { build } from './tool.js'

// jsdom has no workers: the work is done on the spot, through the same messages.
// One pattern stands for those that never finish.
const HANGS = '(a+)+$'
const Fake = fakeWorkerClass((values) =>
  values.find === HANGS ? new Promise(() => {}) : build(values),
)
beforeEach(() => {
  vi.stubGlobal('Worker', Fake)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const box = (name) => screen.getByRole('textbox', { name })
const count = () => document.querySelector('[data-output="count"]')
const useRegex = () => userEvent.click(screen.getByRole('switch', { name: /^Regular expression/ }))

describe('FindAndReplace', () => {
  it('replaces plain text on the page, without a worker', async () => {
    const before = Fake.made.length
    renderWithTheme(<FindAndReplace />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(count()).toHaveTextContent('3'))
    expect(box('Result')).toHaveValue('The color of the sky is a colorful color.')
    expect(Fake.made).toHaveLength(before)
  })

  it('runs a regular expression in a worker', async () => {
    const before = Fake.made.length
    renderWithTheme(<FindAndReplace />)
    await userEvent.type(box('Text'), 'Lovelace, Ada')
    await useRegex()
    expect(Fake.made).toHaveLength(before)
    await userEvent.click(box('Find'))
    await userEvent.paste('(\\w+), (\\w+)')
    await userEvent.click(box('Replace with'))
    await userEvent.paste('$2 $1')
    await vi.waitFor(() => expect(box('Result')).toHaveValue('Ada Lovelace'))
    expect(count()).toHaveTextContent('1')
    expect(Fake.made.length).toBeGreaterThan(before)
  })

  it('says what is wrong with a pattern', async () => {
    renderWithTheme(<FindAndReplace />)
    await userEvent.type(box('Text'), 'a')
    await useRegex()
    await userEvent.type(box('Find'), '(a')
    expect(await screen.findByText(/The regular expression is not valid/)).toBeInTheDocument()
  })

  it('stops a pattern that does not finish, and goes on with the next one', async () => {
    renderWithTheme(<FindAndReplace />)
    await userEvent.type(box('Text'), 'aaab')
    await useRegex()
    await userEvent.click(box('Find'))
    await userEvent.paste(HANGS)
    expect(
      await screen.findByText(/stopped after 2 seconds/, undefined, { timeout: 4000 }),
    ).toBeInTheDocument()
    expect(Fake.made.at(-1).stopped).toBe(true)

    await userEvent.clear(box('Find'))
    await userEvent.type(box('Find'), 'a+')
    await vi.waitFor(() => expect(count()).toHaveTextContent('1'))
    expect(box('Result')).toHaveValue('b')
    expect(screen.queryByText(/stopped after 2 seconds/)).not.toBeInTheDocument()
  })
})
