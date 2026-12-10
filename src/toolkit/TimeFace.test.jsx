import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { TimeFace } from './TimeFace.jsx'

describe('TimeFace', () => {
  it('shows the time as a timer that is not read out at every change', () => {
    renderWithTheme(<TimeFace label="Time left">04:59</TimeFace>)
    const face = screen.getByRole('timer', { name: 'Time left' })
    expect(face).toHaveTextContent('04:59')
    expect(face).toHaveAttribute('aria-live', 'off')
    expect(face).toHaveAttribute('data-output', 'time')
  })
})
