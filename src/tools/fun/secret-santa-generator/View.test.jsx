import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import SecretSantaGenerator from './View.jsx'

const rows = () => within(screen.getByRole('list', { name: 'Draw' })).getAllByRole('listitem')
const lines = () => rows().map((row) => row.querySelector('p').textContent)
const press = (name) => userEvent.click(screen.getByRole('button', { name }))
const announced = () => document.querySelector('[data-output="announcement"]').textContent

async function example() {
  renderWithTheme(<SecretSantaGenerator />)
  expect(screen.queryByRole('list', { name: 'Draw' })).toBeNull()
  await press('Try this example')
  await vi.waitFor(() => expect(rows()).toHaveLength(5))
}

describe('SecretSantaGenerator', () => {
  it('keeps every name covered until its button is pressed, one at a time', async () => {
    await example()
    expect(lines()).toEqual(
      ['Alice', 'Bob', 'Carol', 'Dave', 'Erin'].map((name) => `${name} gives to …`),
    )
    expect(document.querySelector('[data-receiver]')).toBeNull()
    expect(announced()).toBe('')

    await press('Show who Bob gives to')
    expect(lines()[1]).toBe('Bob gives to Dave')
    expect(announced()).toBe('Bob gives to Dave')
    expect(document.querySelectorAll('[data-receiver]')).toHaveLength(1)

    // The next person: Bob's name is covered again.
    await press('Show who Erin gives to')
    expect(lines()).toEqual([
      'Alice gives to …',
      'Bob gives to …',
      'Carol gives to …',
      'Dave gives to …',
      'Erin gives to Alice',
    ])
    await press('Hide who Erin gives to')
    expect(document.querySelector('[data-receiver]')).toBeNull()
    expect(announced()).toBe('')
  })

  it('shows the organizer the whole list, to copy', async () => {
    await example()
    expect(screen.queryByRole('button', { name: 'Copy the list' })).toBeNull()
    await userEvent.click(screen.getByRole('switch', { name: /Show the whole list/ }))
    expect(lines()).toEqual([
      'Alice gives to Carol',
      'Bob gives to Dave',
      'Carol gives to Bob',
      'Dave gives to Erin',
      'Erin gives to Alice',
    ])
    expect(screen.getByRole('button', { name: 'Copy the list' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Hide who Bob gives to' })).toBeDisabled()
    // The whole list is not read out.
    expect(announced()).toBe('')
    await userEvent.click(screen.getByRole('switch', { name: /Show the whole list/ }))
    expect(document.querySelector('[data-receiver]')).toBeNull()
  })

  it('covers everything again for a new draw', async () => {
    await example()
    await press('Show who Alice gives to')
    await userEvent.click(screen.getByRole('switch', { name: /Show the whole list/ }))
    expect(document.querySelectorAll('[data-receiver]')).toHaveLength(5)
    await press('Draw again')
    await vi.waitFor(() => expect(document.querySelector('[data-receiver]')).toBeNull())
    expect(screen.getByRole('switch', { name: /Show the whole list/ })).not.toBeChecked()
  })

  it('says what is wrong with the pairs', async () => {
    await example()
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Pairs that must not draw each other' }),
      'Alice, Zoe',
    )
    expect(
      await screen.findByText('“Zoe” in the pair “Alice, Zoe” is not on the list of names.'),
    ).toBeVisible()
  })
})
