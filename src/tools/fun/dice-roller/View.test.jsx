import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import DiceRoller from './View.jsx'
import { examples } from './tool.js'

const total = () => document.querySelector('[data-output="total"]')
const dice = () => document.querySelectorAll('[data-output="dice"] > *')

describe('DiceRoller', () => {
  it('rolls on load, and again on request', async () => {
    renderWithTheme(<DiceRoller />)
    await vi.waitFor(() => expect(dice()).toHaveLength(2))
    expect(screen.getByText('Total of 2d6')).toBeInTheDocument()
    const sum = () => [...dice()].reduce((value, die) => value + Number(die.textContent), 0)
    expect(Number(total().textContent)).toBe(sum())

    const count = screen.getByRole('textbox', { name: 'Number of dice' })
    await userEvent.clear(count)
    await userEvent.type(count, '40')
    await vi.waitFor(() => expect(dice()).toHaveLength(40))
    const first = [...dice()].map((die) => die.textContent).join()
    await userEvent.click(screen.getByRole('button', { name: 'Roll again' }))
    await vi.waitFor(() => expect([...dice()].map((die) => die.textContent).join()).not.toBe(first))
  })

  it('shows the example roll', async () => {
    renderWithTheme(<DiceRoller />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const [{ output }] = examples
    await vi.waitFor(() =>
      expect([...dice()].map((die) => Number(die.textContent))).toEqual(output.rolls),
    )
    expect(total()).toHaveTextContent(String(output.total))
  })
})
