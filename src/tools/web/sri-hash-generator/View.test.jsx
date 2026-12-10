import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import SriHashGenerator from './View.jsx'
import { examples } from './tool.js'

const choose = (file) =>
  fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } })
const box = (name) => screen.queryByRole('textbox', { name })
const paste = (text) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'Or paste its content' }), {
    target: { value: text },
  })
const info = () => document.querySelector('[data-output="info"]')
const [hello] = examples

describe('SriHashGenerator', () => {
  it('hashes a pasted text and writes the script tag', async () => {
    renderWithTheme(<SriHashGenerator />)
    expect(box('Integrity value')).toBeNull()
    paste(hello.text)
    await vi.waitFor(() => expect(box('Integrity value')).toHaveValue(hello.values.sha384))
    expect(info()).toHaveTextContent('Pasted text, 23 bytes')
    expect(box('Tag')).toHaveValue(
      `<script src="script.js" integrity="${hello.values.sha384}" crossorigin="anonymous"></script>`,
    )

    await userEvent.click(screen.getByRole('radio', { name: 'SHA-256' }))
    expect(box('Integrity value')).toHaveValue(hello.values.sha256)
    await userEvent.click(screen.getByRole('radio', { name: 'SHA-512' }))
    expect(box('Integrity value')).toHaveValue(hello.values.sha512)

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Address of the file, as the page loads it' }),
      'https://cdn.example.com/hello.js',
    )
    await userEvent.click(screen.getByRole('radio', { name: 'Style sheet' }))
    expect(box('Tag')).toHaveValue(
      `<link rel="stylesheet" href="https://cdn.example.com/hello.js" integrity="${hello.values.sha512}" crossorigin="anonymous">`,
    )
  })

  it('hashes a chosen file, and picks the tag from its name', async () => {
    renderWithTheme(<SriHashGenerator />)
    choose(new File(['body{margin:0}\n'], 'site.css', { type: 'text/css' }))
    await screen.findByText('site.css')
    expect(info()).toHaveTextContent('site.css, 15 bytes')
    expect(box('Integrity value')).toHaveValue(examples[1].values.sha384)
    expect(box('Tag')).toHaveValue(
      `<link rel="stylesheet" href="site.css" integrity="${examples[1].values.sha384}" crossorigin="anonymous">`,
    )
    expect(screen.getByRole('radio', { name: 'Style sheet' })).toBeChecked()
  })

  it('goes by what was given last: a text after a file, a file after a text', async () => {
    renderWithTheme(<SriHashGenerator />)
    choose(new File(['body{margin:0}\n'], 'site.css'))
    await screen.findByText('site.css')
    paste(hello.text)
    await vi.waitFor(() => expect(box('Integrity value')).toHaveValue(hello.values.sha384))
    expect(info()).toHaveTextContent('Pasted text')

    choose(new File([hello.text], 'hello.js'))
    await screen.findByText('hello.js')
    expect(screen.getByRole('textbox', { name: 'Or paste its content' })).toHaveValue('')
    expect(box('Tag').value).toContain('<script src="hello.js"')

    paste('')
    expect(info()).toHaveTextContent('hello.js')
  })

  it('shows nothing until there is something to hash, and refuses a huge file', async () => {
    renderWithTheme(<SriHashGenerator />)
    expect(info()).toBeNull()
    const large = new File(['x'], 'large.js')
    Object.defineProperty(large, 'size', { value: 21 * 1024 * 1024 })
    choose(large)
    expect(await screen.findByText(/the limit is 20 MB/)).toBeInTheDocument()
    expect(box('Integrity value')).toBeNull()
  })
})
