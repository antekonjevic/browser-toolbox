import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import DecryptText from '../decrypt-text/View.jsx'
import EncryptText from './View.jsx'

const box = (name) => screen.getByRole('textbox', { name })
const MESSAGE = /^AQAJJ8[A-Za-z0-9+/]+={0,2}$/

describe('EncryptText and DecryptText', () => {
  it('encrypts with a password that stays hidden, anew on request', async () => {
    renderWithTheme(<EncryptText />)
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Encrypt again' })).toBeDisabled()

    await userEvent.type(box('Text'), 'hello')
    // Without a password there is nothing yet.
    expect(box('Encrypted text')).toHaveValue('')
    await userEvent.type(password, 'secret')
    await vi.waitFor(() => expect(box('Encrypted text').value).toMatch(MESSAGE))
    const first = box('Encrypted text').value

    await userEvent.click(screen.getByRole('button', { name: 'Encrypt again' }))
    await vi.waitFor(() => expect(box('Encrypted text')).not.toHaveValue(first))
    expect(box('Encrypted text').value).toMatch(MESSAGE)
    expect(box('Encrypted text').value).toHaveLength(first.length)
  })

  it('shows the example it describes', async () => {
    renderWithTheme(<EncryptText />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(box('Encrypted text').value).toMatch(MESSAGE))
    expect(box('Text')).toHaveValue('Meet me at the old bridge at nine.')
  })

  it('reads the message again with the same password, and with no other', async () => {
    const { unmount } = renderWithTheme(<EncryptText />)
    await userEvent.type(box('Text'), 'hello there')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await vi.waitFor(() => expect(box('Encrypted text').value).toMatch(MESSAGE))
    const message = box('Encrypted text').value
    unmount()

    renderWithTheme(<DecryptText />)
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    await userEvent.click(box(/^Encrypted text/))
    await userEvent.paste(message)
    await userEvent.type(password, 'secret')
    await vi.waitFor(() => expect(box('Text')).toHaveValue('hello there'))

    await userEvent.type(password, '!')
    expect(
      await screen.findByText(/the password is wrong, or the message was changed/),
    ).toBeInTheDocument()
    expect(box('Text')).toHaveValue('')
  })
})
