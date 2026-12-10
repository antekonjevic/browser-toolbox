import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import BcryptChecker from './View.jsx'

const type = (name, value) =>
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })

describe('BcryptChecker', () => {
  it('says whether the password gives the hash', async () => {
    renderWithTheme(<BcryptChecker />)
    expect(screen.getByText(/Enter a password and a bcrypt hash/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    expect(await screen.findByText('Match', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getByText(/The hash is version 2b with cost 10\./)).toBeInTheDocument()

    type('Password', 'something else')
    expect(await screen.findByText('No match', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getByText(/made from a different password/)).toBeInTheDocument()
  })

  it('explains what is not a hash', async () => {
    renderWithTheme(<BcryptChecker />)
    type('Password', 'x')
    type('Bcrypt hash', 'abc')
    expect(await screen.findByText(/This is not a bcrypt hash/)).toBeInTheDocument()
    expect(document.querySelector('[data-output="verdict"]')).toBeNull()
  })
})
