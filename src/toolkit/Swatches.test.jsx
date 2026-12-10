import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { Swatches } from './Swatches.jsx'

describe('Swatches', () => {
  it('shows each color, named by its code', () => {
    renderWithTheme(<Swatches colors={['#ff8800', '#1c7ed680', '#ff8800']} />)
    const group = screen.getByRole('group', { name: 'Colors' })
    expect(group).toHaveAttribute('data-output', 'swatches')
    const shown = screen.getAllByRole('img')
    expect(shown.map((swatch) => swatch.getAttribute('aria-label'))).toEqual([
      '#ff8800',
      '#1c7ed680',
      '#ff8800',
    ])
    expect(shown[1]).toHaveAttribute('data-color', '#1c7ed680')
    expect(shown[1].style.background).toContain('repeating-conic-gradient')
  })

  it('writes a label under each color when asked to', () => {
    renderWithTheme(
      <Swatches label="Shades" named colors={[{ color: '#ff8800', label: '500' }, '#000000']} />,
    )
    expect(screen.getByRole('group', { name: 'Shades' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '500' })).toHaveAttribute('data-color', '#ff8800')
    expect(screen.getByText('500')).toBeInTheDocument()
    expect(screen.getByText('#000000')).toBeInTheDocument()
  })

  it('shows nothing when there are no colors', () => {
    renderWithTheme(<Swatches colors={[]} />)
    expect(screen.queryByRole('group')).toBeNull()
  })
})
