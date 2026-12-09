import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import ChmodCalculator from './View.jsx'

const mode = () => screen.getByRole('textbox', { name: 'Mode' })
const box = (name) => screen.getByRole('checkbox', { name })
const shown = (id) => document.querySelector(`[data-output="${id}"]`)

describe('ChmodCalculator', () => {
  it('starts at 644 and follows the boxes', async () => {
    renderWithTheme(<ChmodCalculator />)
    expect(mode()).toHaveValue('644')
    expect(box('Owner: write')).toBeChecked()
    expect(box('Others: write')).not.toBeChecked()
    expect(shown('listing')).toHaveTextContent('rw-r--r--')

    await userEvent.click(box('Owner: execute'))
    await userEvent.click(box('Group: execute'))
    await userEvent.click(box('Others: execute'))
    expect(mode()).toHaveValue('755')
    expect(shown('command')).toHaveTextContent('chmod 755 FILE')
    expect(shown('symbolic')).toHaveTextContent('chmod u=rwx,go=rx FILE')
    expect(shown('words')).toHaveTextContent('Group: may read and execute.')

    await userEvent.click(box('Set user ID (setuid)'))
    expect(mode()).toHaveValue('4755')
    expect(shown('listing')).toHaveTextContent('rwsr-xr-x')
  })

  it('follows the text, and keeps the boxes while the text cannot be read', async () => {
    renderWithTheme(<ChmodCalculator />)
    await userEvent.clear(mode())
    expect(screen.getByText(/Write the mode as a number/)).toBeInTheDocument()
    expect(box('Owner: read')).toBeChecked()

    await userEvent.type(mode(), 'rwxrwx--T')
    expect(screen.queryByText(/Write the mode as a number/)).toBeNull()
    expect(shown('octal')).toHaveTextContent('1770')
    expect(box('Sticky bit')).toBeChecked()
    expect(box('Others: read')).not.toBeChecked()
    expect(box('Group: write')).toBeChecked()
  })
})
