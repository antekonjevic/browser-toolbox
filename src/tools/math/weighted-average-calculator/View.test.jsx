import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import View from './View.jsx'

const result = (id) => document.querySelector(`[data-output="${id}"]`)
const rows = () => document.querySelectorAll('[data-row]')
const cell = (name) => screen.getByRole('textbox', { name })
const working = () => screen.getByRole('textbox', { name: 'Working' })

describe('weighted average calculator', () => {
  it('works out the three rows it starts with', async () => {
    renderWithTheme(<View />)
    await vi.waitFor(() => expect(result('average')).toHaveTextContent('79'))
    expect(result('weights')).toHaveTextContent('100')
    expect(result('count')).toHaveTextContent('3')
    expect(result('plain')).toHaveTextContent('80')
    expect(rows()).toHaveLength(3)
    expect(working().value.split('\n')).toHaveLength(4)
    expect(screen.getByRole('group', { name: 'Values and their weights' })).toHaveTextContent(
      'Empty rows are left out.',
    )
  })

  it('follows the rows as they change', async () => {
    renderWithTheme(<View />)
    await userEvent.clear(cell('Weight, row 3'))
    await userEvent.type(cell('Weight, row 3'), '140')
    await vi.waitFor(() => expect(result('average')).toHaveTextContent('74.5'))
    expect(working().value).toMatch(/\n14900 \u{f7} 200 = 74\.5$/u)
  })

  it('adds and removes rows', async () => {
    renderWithTheme(<View />)
    await userEvent.click(screen.getByRole('button', { name: 'Add a row' }))
    expect(rows()).toHaveLength(4)
    await userEvent.type(cell('Value, row 4'), '100')
    expect(await screen.findByText('Row 4 has a value but no weight.')).toBeInTheDocument()
    await userEvent.type(cell('Weight, row 4'), '100')
    await vi.waitFor(() => expect(result('average')).toHaveTextContent('89.5'))
    await userEvent.click(screen.getByRole('button', { name: 'Remove row 4' }))
    await vi.waitFor(() => expect(result('average')).toHaveTextContent('79'))
    expect(rows()).toHaveLength(3)
  })

  it('keeps the last row', async () => {
    renderWithTheme(<View />)
    await userEvent.click(screen.getByRole('button', { name: 'Remove row 3' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove row 2' }))
    expect(rows()).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Remove row 1' })).toBeDisabled()
    await vi.waitFor(() => expect(result('average')).toHaveTextContent('90'))
  })
})
