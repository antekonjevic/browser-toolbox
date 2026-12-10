import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import Asn1Parser from './View.jsx'

const input = () => screen.getByRole('textbox', { name: /ASN.1 data/ })
const paste = (text) => fireEvent.change(input(), { target: { value: text } })

describe('Asn1Parser', () => {
  it('shows nothing until there is input', () => {
    renderWithTheme(<Asn1Parser />)
    expect(document.querySelector('[data-output="tree"]')).toBeNull()
    paste('   ')
    expect(document.querySelector('[data-output="tree"]')).toBeNull()
  })

  it('shows hex input as a tree with offsets', async () => {
    renderWithTheme(<Asn1Parser />)
    paste('30 06 02 01 07 0c 01 41')
    const tree = await screen.findByRole('region', { name: 'hex, 8 bytes' })
    const items = tree.querySelectorAll('li')
    expect([...items].map((item) => item.textContent)).toEqual([
      expect.stringMatching(/^SEQUENCE \(2 elements\) at 0, 2\+6 bytes/),
      'INTEGER 7 at 2, 2+1 bytes',
      'UTF8String A at 5, 2+1 bytes',
    ])
    expect(screen.getByRole('button', { name: 'Copy tree as text' })).toBeEnabled()
  })

  it('loads the example certificate', async () => {
    renderWithTheme(<Asn1Parser />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const tree = await screen.findByRole('region', { name: 'CERTIFICATE, PEM, 522 bytes' })
    expect(tree).toHaveTextContent('2.5.29.17 subjectAltName')
    expect(tree).toHaveTextContent('“www.example.com”')
  })

  it('explains input it cannot read', async () => {
    renderWithTheme(<Asn1Parser />)
    paste('30 05 00')
    expect(await screen.findByText(/The data ends inside the value/)).toBeInTheDocument()
    paste('not *asn1*')
    expect(await screen.findByText('This is not PEM, hex or Base64.')).toBeInTheDocument()
  })
})
