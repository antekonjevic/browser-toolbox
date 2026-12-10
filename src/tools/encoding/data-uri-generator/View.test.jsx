import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import DataUriGenerator from './View.jsx'

const choose = (file) =>
  fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } })
const output = () => screen.queryByRole('textbox', { name: 'Data URI' })
const type = () => screen.getByRole('textbox', { name: 'MIME type' })

describe('DataUriGenerator', () => {
  it('writes a file as Base64, or as text', async () => {
    renderWithTheme(<DataUriGenerator />)
    expect(output()).toBeNull()
    choose(new File(['Hello, world!'], 'hello.txt', { type: 'text/plain' }))
    await screen.findByText('hello.txt')
    expect(output()).toHaveValue('data:text/plain;base64,SGVsbG8sIHdvcmxkIQ==')
    expect(type()).toHaveValue('text/plain')
    expect(document.querySelector('[data-output="info"]')).toHaveTextContent(
      'hello.txt13 bytes, 43 bytes as a data URI',
    )

    await userEvent.click(screen.getByRole('radio', { name: 'Percent-encoded text' }))
    expect(output()).toHaveValue('data:text/plain;charset=utf-8,Hello%2C%20world!')
  })

  it('takes a corrected type, and says when the type cannot be right', async () => {
    renderWithTheme(<DataUriGenerator />)
    choose(new File([Uint8Array.from([0xff, 0xd8, 0xff])], 'photo'))
    await screen.findByText('photo')
    expect(type()).toHaveValue('application/octet-stream')
    await userEvent.clear(type())
    expect(screen.getByText(/The MIME type has two parts/)).toBeInTheDocument()
    expect(output()).toHaveValue('')
    await userEvent.type(type(), 'image/jpeg')
    expect(output()).toHaveValue('data:image/jpeg;base64,/9j/')

    await userEvent.click(screen.getByRole('radio', { name: 'Percent-encoded text' }))
    expect(screen.getByText(/This file is not text/)).toBeInTheDocument()
  })

  it('refuses a file that is too large, and takes a pasted one', async () => {
    renderWithTheme(<DataUriGenerator />)
    const large = new File(['x'], 'large.bin')
    Object.defineProperty(large, 'size', { value: 6 * 1024 * 1024 })
    choose(large)
    expect(await screen.findByText(/the limit is 5 MB/)).toBeInTheDocument()
    expect(output()).toBeNull()

    fireEvent.paste(document, {
      clipboardData: { files: [new File(['{}'], 'a.json', { type: 'application/json' })] },
    })
    await screen.findByText('a.json')
    expect(output()).toHaveValue('data:application/json;base64,e30=')
  })
})
