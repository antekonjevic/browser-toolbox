import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import EnvDiff from './View.jsx'

const output = () => screen.getByRole('textbox', { name: 'Comparison' })

describe('EnvDiff', () => {
  it('compares the example, showing values only when asked', async () => {
    renderWithTheme(<EnvDiff />)
    expect(output()).toHaveValue('')
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    expect(output().value).toMatch(/^1 the same, 1 different, 2 only in the first file/)
    expect(output().value).toMatch(/Different values \(1\):\n {2}PORT$/)
    await userEvent.click(screen.getByRole('switch', { name: /Show values that differ/ }))
    expect(output().value).toMatch(/ {2}PORT: "3000" → "8080"$/)
  })

  it('names the file with an error', () => {
    renderWithTheme(<EnvDiff />)
    fireEvent.change(screen.getByRole('textbox', { name: 'First .env file' }), {
      target: { value: 'A=1' },
    })
    fireEvent.change(screen.getByRole('textbox', { name: 'Second .env file' }), {
      target: { value: 'oops' },
    })
    expect(screen.getByText(/^Second file, line 1:/)).toBeInTheDocument()
    expect(output()).toHaveValue('')
  })
})
