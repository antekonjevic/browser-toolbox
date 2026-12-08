import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import AsciiTable from './View.jsx'

const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)
const filter = (value) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'Filter' }), { target: { value } })

describe('AsciiTable', () => {
  it('lists all 128 characters', () => {
    renderWithTheme(<AsciiTable />)
    expect(bodyRows()).toHaveLength(128)
    expect(screen.getByText('All 128 characters')).toBeInTheDocument()
    expect(bodyRows()[10]).toHaveTextContent('100A01200001010LFLine feed \\n')
    expect(bodyRows()[32]).toHaveTextContent('322004000100000SPSpace')
  })

  it('filters by character, code or name', () => {
    renderWithTheme(<AsciiTable />)
    filter('0x41')
    expect(bodyRows()).toHaveLength(1)
    expect(bodyRows()[0]).toHaveTextContent('Capital letter A')
    expect(screen.getByText('1 of 128 characters')).toBeInTheDocument()
    filter('nothing like this')
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(1)
  })
})
