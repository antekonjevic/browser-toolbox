import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import MarkdownPreview from './View.jsx'

describe('MarkdownPreview', () => {
  it('shows the formatted example', async () => {
    renderWithTheme(<MarkdownPreview />)
    expect(screen.getByText('The formatted text appears here.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy HTML' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const preview = screen.getByRole('region', { name: 'Preview' })
    expect(
      await screen.findByRole('heading', { name: 'Release notes', level: 1 }),
    ).toBeInTheDocument()
    expect(preview.querySelector('table')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Copy HTML' })).toBeEnabled()
  })

  it('never runs scripts from the text', async () => {
    renderWithTheme(<MarkdownPreview />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Markdown' }), {
      target: { value: '<img src=x onerror="window.hacked=1">' },
    })
    expect(await screen.findByText(/\[Image, not loaded/)).toBeInTheDocument()
    expect(document.querySelector('[data-output="preview"] img')).toBeNull()
    expect(window.hacked).toBeUndefined()
  })
})
