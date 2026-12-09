import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import HexViewer from './View.jsx'

const choose = (file) =>
  fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } })
const dump = () => screen.queryByRole('textbox', { name: 'Hex dump' })
const range = () => document.querySelector('[data-output="range"]')
const button = (name) => screen.queryByRole('button', { name })

describe('HexViewer', () => {
  it('shows the bytes of a small file on one page', async () => {
    renderWithTheme(<HexViewer />)
    expect(dump()).toBeNull()
    choose(new File(['Hello'], 'hello.txt'))
    await vi.waitFor(() =>
      expect(dump()).toHaveValue(
        '00000000  48 65 6c 6c 6f                                    |Hello|',
      ),
    )
    expect(range()).toHaveTextContent('Bytes 0 to 4 of 5')
    expect(button('Next page')).toBeNull()
    expect(document.querySelector('[data-output="info"]')).toHaveTextContent('hello.txt5 bytes')
  })

  it('pages through a large file, and jumps to an offset', async () => {
    renderWithTheme(<HexViewer />)
    const bytes = new Uint8Array(9000).fill(0x41)
    bytes[8999] = 0x5a
    choose(new File([bytes], 'large.bin'))
    await vi.waitFor(() =>
      expect(range()).toHaveTextContent('Bytes 0 to 4,095 of 9,000 (page 1 of 3)'),
    )
    expect(button('Previous page')).toBeDisabled()

    await userEvent.click(button('Next page'))
    await vi.waitFor(() => expect(range()).toHaveTextContent('Bytes 4,096 to 8,191 of 9,000'))
    expect(dump().value.startsWith('00001000  41 41')).toBe(true)
    await userEvent.click(button('Previous page'))
    await vi.waitFor(() => expect(range()).toHaveTextContent('(page 1 of 3)'))

    await userEvent.type(screen.getByRole('textbox', { name: 'Go to offset' }), '0x2327{Enter}')
    await vi.waitFor(() => expect(range()).toHaveTextContent('Bytes 8,192 to 8,999 of 9,000'))
    expect(button('Next page')).toBeDisabled()
    expect(dump().value.endsWith('|AAAAAAAZ|')).toBe(true)

    await userEvent.clear(screen.getByRole('textbox', { name: 'Go to offset' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Go to offset' }), '9000')
    await userEvent.click(button('Go'))
    expect(screen.getByText(/its last offset is 8,999/)).toBeInTheDocument()

    // Another file starts at its first page, without the old message.
    choose(new File(['x'], 'small'))
    await vi.waitFor(() => expect(range()).toHaveTextContent('Bytes 0 to 0 of 1'))
    expect(screen.queryByText(/its last offset/)).toBeNull()
  })
})
