import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../tests/render.jsx'
import { TwoInputs } from './TwoInputs.jsx'

describe('TwoInputs', () => {
  it('reports edits to either side and swaps them', async () => {
    const onChange = vi.fn()
    renderWithTheme(
      <TwoInputs labels={['Before', 'After']} values={['a', 'b']} onChange={onChange} />,
    )
    fireEvent.change(screen.getByRole('textbox', { name: 'After' }), { target: { value: 'c' } })
    expect(onChange).toHaveBeenLastCalledWith(['a', 'c'])
    fireEvent.change(screen.getByRole('textbox', { name: 'Before' }), { target: { value: 'd' } })
    expect(onChange).toHaveBeenLastCalledWith(['d', 'b'])
    await userEvent.click(screen.getByRole('button', { name: 'Swap' }))
    expect(onChange).toHaveBeenLastCalledWith(['b', 'a'])
  })

  it('can use the normal font', () => {
    renderWithTheme(
      <TwoInputs labels={['A', 'B']} values={['', '']} onChange={() => {}} monospace={false} />,
    )
    expect(screen.getByRole('textbox', { name: 'A' }).style.fontFamily).toBe('')
  })
})
