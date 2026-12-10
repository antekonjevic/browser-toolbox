import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { RowsField } from './RowsField.jsx'

const field = {
  id: 'rows',
  type: 'items',
  label: 'Things to compare',
  description: 'Empty rows are left out.',
  columns: [
    { key: 'name', label: 'Name', name: true },
    { key: 'price', label: 'Price' },
    { key: 'amount', label: 'Amount' },
  ],
  empty: () => ({ name: '', price: '', amount: '' }),
}

const START = [
  { name: 'Small', price: '2.40', amount: '250' },
  { name: 'Large', price: '4.10', amount: '500' },
]

function Rows({ start = START, shape = field }) {
  const [value, setValue] = useState(start)
  return (
    <>
      <RowsField field={shape} value={value} onChange={setValue} />
      <output data-testid="value">{JSON.stringify(value)}</output>
    </>
  )
}

const held = () => JSON.parse(screen.getByTestId('value').textContent)
const cell = (name) => screen.getByRole('textbox', { name })

describe('RowsField', () => {
  it('draws a labelled group with a text box for every column of every row', () => {
    renderWithTheme(<Rows />)
    const group = screen.getByRole('group', { name: 'Things to compare' })
    expect(group).toHaveTextContent('Empty rows are left out.')
    expect(document.querySelectorAll('[data-row]')).toHaveLength(2)
    expect(cell('Name, row 1')).toHaveValue('Small')
    expect(cell('Price, row 2')).toHaveValue('4.10')
    expect(cell('Amount, row 2')).toHaveValue('500')
    expect(document.querySelector('[data-row="1"]')).toHaveAttribute('data-cells', '3')
    expect(document.querySelector('[data-row="1"]')).toHaveAttribute('data-named')
  })

  it('gives numbers alone columns of the same width', () => {
    const numbers = { ...field, columns: field.columns.slice(1) }
    renderWithTheme(<Rows shape={numbers} />)
    const row = document.querySelector('[data-row="1"]')
    expect(row).toHaveAttribute('data-cells', '2')
    expect(row).not.toHaveAttribute('data-named')
  })

  it('asks for a number pad except where words go', () => {
    renderWithTheme(<Rows />)
    expect(cell('Name, row 1')).not.toHaveAttribute('inputmode')
    expect(cell('Price, row 1')).toHaveAttribute('inputmode', 'decimal')
  })

  it('changes one cell and leaves the others', async () => {
    renderWithTheme(<Rows />)
    await userEvent.clear(cell('Price, row 2'))
    await userEvent.type(cell('Price, row 2'), '3.95')
    expect(held()).toEqual([START[0], { ...START[1], price: '3.95' }])
  })

  it('adds an empty row and removes any row but the last one', async () => {
    renderWithTheme(<Rows />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a row' }))
    expect(held()).toEqual([...START, { name: '', price: '', amount: '' }])
    await userEvent.click(screen.getByRole('button', { name: 'Remove row 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove row 2' }))
    expect(held()).toEqual([START[1]])
    expect(screen.getByRole('button', { name: 'Remove row 1' })).toBeDisabled()
  })

  it('needs no description', () => {
    renderWithTheme(<Rows shape={{ ...field, description: undefined }} />)
    expect(screen.getByRole('group', { name: 'Things to compare' }).querySelector('p')).toBeNull()
  })
})
