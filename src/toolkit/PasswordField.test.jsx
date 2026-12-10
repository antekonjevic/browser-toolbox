import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { PasswordField } from './PasswordField.jsx'

describe('PasswordField', () => {
  it('hides a password until the user asks to see it', async () => {
    const onChange = vi.fn()
    const field = {
      id: 'key',
      type: 'password',
      label: 'Password',
      default: '',
      description: 'Never sent',
    }
    renderWithTheme(
      <PasswordField field={field} value="abc" error="Too short." onChange={onChange} />,
    )
    const input = screen.getByLabelText('Password')
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveAttribute('autocomplete', 'off')
    expect(input).toHaveAccessibleDescription(/Never sent/)
    expect(screen.getByText('Too short.')).toBeInTheDocument()
    await userEvent.type(input, 'd')
    expect(onChange).toHaveBeenLastCalledWith('abcd')

    const show = screen.getByRole('button', { name: 'Show password' })
    expect(show).toHaveAttribute('aria-pressed', 'false')
    expect(show).toHaveAttribute('tabindex', '0')
    await userEvent.click(show)
    expect(input).toHaveAttribute('type', 'text')
    expect(show).toHaveAttribute('aria-pressed', 'true')
  })
})
