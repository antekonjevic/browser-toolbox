import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import View from './View.jsx'

const result = (id) => document.querySelector(`[data-output="${id}"]`)
const rows = () => document.querySelectorAll('[data-row]')
const cell = (name) => screen.getByRole('textbox', { name })
const ranking = () => screen.getByRole('textbox', { name: 'From the cheapest to the dearest' })

describe('unit price calculator', () => {
  it('compares the two packs it starts with', async () => {
    renderWithTheme(<View />)
    await vi.waitFor(() => expect(result('best')).toHaveTextContent('Large pack'))
    expect(result('price')).toHaveTextContent('0.82')
    expect(result('saves')).toHaveTextContent('14.6%')
    expect(result('count')).toHaveTextContent('2')
    expect(rows()).toHaveLength(2)
    expect(ranking().value.split('\n')).toEqual([
      '1. Large pack: 0.82 for 100 units, the cheapest',
      '2. Small pack: 0.96 for 100 units, 17.07% more',
    ])
    expect(screen.getByRole('group', { name: 'Items to compare' })).toHaveTextContent(
      'all in the same unit',
    )
  })

  it('follows a price as it changes', async () => {
    renderWithTheme(<View />)
    await userEvent.clear(cell('Price, row 1'))
    await userEvent.type(cell('Price, row 1'), '1.90')
    await vi.waitFor(() => expect(result('best')).toHaveTextContent('Small pack'))
    expect(result('price')).toHaveTextContent('0.76')
  })

  it('takes a third item, and says what a row still needs', async () => {
    renderWithTheme(<View />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a row' }))
    expect(rows()).toHaveLength(3)
    await userEvent.type(cell('Price, row 3'), '7')
    expect(await screen.findByText('Row 3 has no amount.')).toBeInTheDocument()
    await userEvent.type(cell('Amount, row 3'), '1000')
    await vi.waitFor(() => expect(result('best')).toHaveTextContent('Item 3'))
    expect(result('count')).toHaveTextContent('3')
    await userEvent.click(screen.getByRole('button', { name: 'Remove row 3' }))
    await vi.waitFor(() => expect(result('best')).toHaveTextContent('Large pack'))
  })

  it('shows the price of another number of units', async () => {
    renderWithTheme(<View />)
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Show the price of' }), '1')
    await vi.waitFor(() => expect(result('price')).toHaveTextContent('0.0082'))
    expect(ranking().value).toContain('for a unit')
  })
})
