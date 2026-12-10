import { screen, within } from '@testing-library/react'
import { createRoutesStub } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { bySlug } from './all-tools.js'
import { ToolPage } from './ToolPage.jsx'

// The tool itself is not the subject here.
vi.mock('#toolkit/ToolArea.jsx', () => ({ ToolArea: () => null }))

function renderPage(slug) {
  const Stub = createRoutesStub([
    { path: '/', Component: () => <ToolPage tool={bySlug.get(slug)} /> },
  ])
  renderWithTheme(<Stub />)
}

const relatedLinks = () =>
  within(screen.getByRole('navigation', { name: 'Related tools' }))
    .getAllByRole('link')
    .map((link) => link.getAttribute('href'))

describe('ToolPage', () => {
  it('shows the title, the description and the notice of the tool', () => {
    renderPage('passphrase-generator')
    const tool = bySlug.get('passphrase-generator')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(tool.title)
    expect(screen.getByText(tool.description)).toBeInTheDocument()
    expect(screen.getByText(tool.notice)).toBeInTheDocument()
  })

  it('links to the inverse once, above the related tools', () => {
    renderPage('url-encode')
    expect(bySlug.get('url-encode').related).toContain('url-decode')
    expect(screen.getByRole('link', { name: 'Switch to URL decode' })).toHaveAttribute(
      'href',
      '/url-decode/',
    )
    expect(relatedLinks()).not.toContain('/url-decode/')
    expect(relatedLinks().length).toBeGreaterThan(0)
  })

  it('lists the related tools of a tool without an inverse', () => {
    renderPage('percentage-calculator')
    expect(screen.queryByRole('link', { name: /^Switch to/ })).not.toBeInTheDocument()
    expect(relatedLinks()).toEqual([
      '/percent-change-calculator/',
      '/discount-calculator/',
      '/tip-calculator/',
      '/proportion-calculator/',
    ])
  })
})
