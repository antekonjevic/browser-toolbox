import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import BionicReadingConverter from './View.jsx'

const preview = () => document.querySelector('[data-output="preview"]')
const bold = () => [...preview().querySelectorAll('b')].map((part) => part.textContent)

describe('BionicReadingConverter', () => {
  it('shows the text with the start of every word in bold', async () => {
    renderWithTheme(<BionicReadingConverter />)
    expect(
      screen.getByText('The text appears here with the start of every word in bold.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy with formatting' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() =>
      expect(preview()).toHaveTextContent(
        'Reading is easier when the eye has an anchor in every word.',
      ),
    )
    expect(bold().slice(0, 4)).toEqual(['Read', 'i', 'eas', 'wh'])
    expect(screen.getByRole('textbox', { name: 'As Markdown' })).toHaveValue(
      '**Read**ing **i**s **eas**ier **wh**en **th**e **ey**e **ha**s **a**n **anc**hor **i**n **eve**ry **wo**rd.',
    )
    expect(screen.getByRole('textbox', { name: 'As HTML' }).value).toMatch(
      /^<p><b>Read<\/b>ing <b>i<\/b>s /,
    )
    expect(screen.getByRole('button', { name: 'Copy with formatting' })).toBeEnabled()
  })

  it('makes more of each word bold on request', async () => {
    renderWithTheme(<BionicReadingConverter />)
    fireEvent.change(screen.getByRole('textbox', { name: 'Text' }), {
      target: { value: 'internationalization' },
    })
    await vi.waitFor(() => expect(bold()).toEqual(['internatio']))
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Bold part of each word' }),
      'long',
    )
    await vi.waitFor(() => expect(bold()).toEqual(['internationali']))
  })
})
