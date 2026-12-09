import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import WordCloudGenerator from './View.jsx'

const image = () => document.querySelector('[data-output="image"]')
const drawn = () => decodeURIComponent(image().src)
const summary = () => document.querySelector('[data-output="summary"]')

describe('WordCloudGenerator', () => {
  it('draws the example, and arranges it again on request', async () => {
    renderWithTheme(<WordCloudGenerator />)
    expect(image()).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(summary()).toHaveTextContent('22 words drawn'))
    expect(drawn()).toContain('>moon</text>')
    expect(drawn()).not.toContain('>the</text>')
    expect(image()).toHaveAttribute(
      'alt',
      'Word cloud. The most used words: one, choose, go, moon, decade',
    )
    const first = drawn()
    await userEvent.click(screen.getByRole('button', { name: 'Arrange again' }))
    await vi.waitFor(() => expect(drawn()).not.toBe(first))
    expect(summary()).toHaveTextContent('22 words drawn')
    expect(screen.getByRole('button', { name: 'PNG at 2×' })).toBeEnabled()
  })

  it('says when there is nothing to draw', async () => {
    renderWithTheme(<WordCloudGenerator />)
    const text = screen.getByRole('textbox', { name: 'Text' })
    fireEvent.change(text, { target: { value: 'hello' } })
    await vi.waitFor(() => expect(summary()).toHaveTextContent(/^1 word drawn$/))
    expect(drawn()).toContain('>hello</text>')

    fireEvent.change(text, { target: { value: 'the and of' } })
    expect(
      await screen.findByText(
        'There are no words to draw. Add more text, or keep the common words.',
      ),
    ).toBeInTheDocument()
    expect(image()).toBeNull()
  })
})
