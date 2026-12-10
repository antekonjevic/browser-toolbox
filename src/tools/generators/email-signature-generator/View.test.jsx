import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import EmailSignatureGenerator from './View.jsx'

const html = () => screen.getByRole('textbox', { name: 'HTML of the signature' })
const preview = () => screen.queryByTitle('Preview of the signature')

describe('EmailSignatureGenerator', () => {
  it('waits for a name, then shows the signature in a frame that can run nothing', async () => {
    renderWithTheme(<EmailSignatureGenerator />)
    expect(screen.getByText('Enter a name to see the signature.')).toBeInTheDocument()
    expect(preview()).toBeNull()
    expect(screen.getByRole('button', { name: 'Copy the signature' })).toBeDisabled()

    await userEvent.type(screen.getByRole('textbox', { name: /^Name/ }), 'Ada <b>')
    await vi.waitFor(() => expect(html().value).toContain('Ada &lt;b&gt;</div>'))
    expect(preview()).toHaveAttribute('sandbox', '')
    expect(preview().getAttribute('srcdoc')).toContain('Ada &lt;b&gt;</div>')
    expect(screen.getByRole('button', { name: 'Copy the signature' })).toBeEnabled()
  })

  it('keeps the image out of the preview and in the signature', async () => {
    renderWithTheme(<EmailSignatureGenerator />)
    await userEvent.type(screen.getByRole('textbox', { name: /^Name/ }), 'Ada')
    await userEvent.type(
      screen.getByRole('textbox', { name: /Photo or logo address/ }),
      'https://example.com/ada.jpg',
    )
    await vi.waitFor(() => expect(html().value).toContain('<img src="https://example.com/ada.jpg"'))
    expect(preview().getAttribute('srcdoc')).not.toContain('example.com')
    expect(preview().getAttribute('srcdoc')).toContain('<img src="data:image/svg+xml,')
    expect(screen.getByText(/The gray box stands in for your image/)).toBeInTheDocument()
  })

  it('shows the example, and explains a wrong address', async () => {
    renderWithTheme(<EmailSignatureGenerator />)
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(html().value).toContain('href="tel:+442079460000"'))
    await userEvent.type(screen.getByRole('textbox', { name: /^Email/ }), '@')
    expect(
      await screen.findByText('The email address is not complete. It looks like name@example.com.'),
    ).toBeInTheDocument()
    expect(html()).toHaveValue('')
    expect(preview()).toBeNull()
  })
})
