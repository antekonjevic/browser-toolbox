import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import FileTypeDetector from './View.jsx'

const choose = (file) =>
  fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } })
const shown = (id) => document.querySelector(`[data-output="${id}"]`)
const PDF = new TextEncoder().encode('%PDF-1.7\n')

describe('FileTypeDetector', () => {
  it('shows what a file is, and that its name does not fit', async () => {
    renderWithTheme(<FileTypeDetector />)
    expect(shown('type')).toBeNull()
    choose(new File([PDF], 'invoice.docx'))
    expect(await screen.findByText('invoice.docx')).toBeInTheDocument()
    expect(shown('type')).toHaveTextContent('PDF document')
    expect(shown('mime')).toHaveTextContent('application/pdf')
    expect(shown('extensions')).toHaveTextContent('.pdf')
    expect(shown('size')).toHaveTextContent('9 bytes')
    expect(shown('start')).toHaveTextContent('25 50 44 46 2D 31 2E 37 0A')
    expect(shown('notes')).toHaveTextContent(
      'The name says .docx, but the bytes say “PDF document”',
    )
  })

  it('says so when it does not know, and shows no notes when there are none', async () => {
    renderWithTheme(<FileTypeDetector />)
    choose(new File([Uint8Array.from([0x93, 0x12, 0xfe, 0x00])], 'mystery'))
    await screen.findByText('mystery')
    expect(shown('type')).toHaveTextContent('Unknown')
    expect(shown('mime')).toHaveTextContent('—')
    expect(shown('notes')).toHaveTextContent('match no format this tool knows')

    fireEvent.paste(document, { clipboardData: { files: [new File([PDF], 'paper')] } })
    await screen.findByText('paper')
    expect(shown('type')).toHaveTextContent('PDF document')
    expect(shown('notes')).toBeNull()
  })
})
