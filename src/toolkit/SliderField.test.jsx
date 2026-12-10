import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { SliderField } from './SliderField.jsx'

describe('SliderField', () => {
  it('shows its label and its value in words, and tells screen readers both', () => {
    renderWithTheme(<SliderField label="Volume" text="40%" value={40} onChange={() => {}} />)
    const slider = screen.getByRole('slider', { name: 'Volume' })
    expect(slider).toHaveAttribute('aria-valuenow', '40')
    expect(slider).toHaveAttribute('aria-valuetext', '40%')
    expect(slider).toHaveAttribute('aria-valuemin', '0')
    expect(slider).toHaveAttribute('aria-valuemax', '100')
    expect(document.querySelector('[data-slider-text]')).toHaveTextContent('40%')
  })

  it('keeps its label for screen readers when it is hidden', () => {
    renderWithTheme(
      <SliderField label="Frequency" text="440 Hz" value={3} onChange={() => {}} hideLabel wide />,
    )
    expect(screen.getByRole('slider', { name: 'Frequency' })).toHaveAttribute(
      'aria-valuetext',
      '440 Hz',
    )
    expect(screen.queryByText('Frequency')).toBeNull()
    expect(document.querySelector('[data-slider-text]')).toBeNull()
  })

  it('moves by its step with the arrow keys, within its limits', () => {
    const onChange = vi.fn()
    renderWithTheme(
      <SliderField
        label="Tempo"
        text="120"
        value={120}
        onChange={onChange}
        min={20}
        max={300}
        step={5}
      />,
    )
    const slider = screen.getByRole('slider', { name: 'Tempo' })
    fireEvent.keyDown(slider, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith(125)
    fireEvent.keyDown(slider, { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith(115)
    fireEvent.keyDown(slider, { key: 'Home' })
    expect(onChange).toHaveBeenLastCalledWith(20)
    fireEvent.keyDown(slider, { key: 'End' })
    expect(onChange).toHaveBeenLastCalledWith(300)
  })
})
