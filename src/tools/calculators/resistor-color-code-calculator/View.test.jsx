import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import View from './View.jsx'

const result = (id) => document.querySelector(`[data-output="${id}"]`)
const bands = () => [...document.querySelectorAll('[data-band]')].map((band) => band.dataset.band)

describe('resistor color code calculator', () => {
  it('shows the value and draws the bands', async () => {
    renderWithTheme(<View />)
    await vi.waitFor(() => expect(result('resistance')).toHaveTextContent('4.7 k\u{3a9}'))
    expect(result('tolerance')).toHaveTextContent('\u{b1}5%')
    expect(result('ohms')).toHaveTextContent('4,700')
    expect(result('tempco')).toHaveTextContent('Not marked')
    expect(
      screen.getByRole('img', { name: 'A resistor with 4 bands: yellow, violet, red, gold' }),
    ).toBeInTheDocument()
    expect(bands()).toEqual(['Yellow', 'Violet', 'Red', 'Gold'])
    expect(screen.queryByRole('combobox', { name: 'Band 3' })).not.toBeInTheDocument()
  })

  it('adds a digit for five bands and a temperature coefficient for six', async () => {
    renderWithTheme(<View />)
    await userEvent.click(screen.getByRole('radio', { name: '5' }))
    await vi.waitFor(() => expect(result('resistance')).toHaveTextContent('47 k\u{3a9}'))
    expect(bands()).toEqual(['Yellow', 'Violet', 'Black', 'Red', 'Gold'])
    await userEvent.click(screen.getByRole('radio', { name: '6' }))
    await vi.waitFor(() => expect(result('tempco')).toHaveTextContent('100 ppm/K'))
    expect(bands()).toEqual(['Yellow', 'Violet', 'Black', 'Red', 'Gold', 'Brown'])
    const positions = [...document.querySelectorAll('[data-band]')].map((band) =>
      Number(band.getAttribute('x')),
    )
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
    expect(new Set(positions).size).toBe(6)
  })

  it('follows a change of color', async () => {
    renderWithTheme(<View />)
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Multiplier' }), 'orange')
    await vi.waitFor(() => expect(result('resistance')).toHaveTextContent('47 k\u{3a9}'))
    expect(bands()).toEqual(['Yellow', 'Violet', 'Orange', 'Gold'])
  })

  it('draws nothing and says why when the first band is black', async () => {
    renderWithTheme(<View />)
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Band 1' }), 'black')
    expect(await screen.findByText(/The first band is never black/)).toBeInTheDocument()
    expect(document.querySelector('[data-output="resistor"]')).toBeNull()
    expect(result('resistance')).toHaveTextContent('\u{2014}')
  })
})
