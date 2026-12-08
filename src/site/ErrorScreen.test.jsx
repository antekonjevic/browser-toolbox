import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { ErrorScreen } from './ErrorScreen.jsx'

describe('ErrorScreen', () => {
  it('explains a page whose code could not load', () => {
    const error = new TypeError('Failed to fetch dynamically imported module: /assets/tool-x.js')
    renderWithTheme(<ErrorScreen error={error} />)
    expect(screen.getByRole('heading', { name: 'This page could not load' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })

  it('names any other error as unexpected', () => {
    renderWithTheme(<ErrorScreen error={new Error('bug')} />)
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument()
  })
})
