import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRoutesStub } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { buildRegistry } from '../lib/registry.js'
import { Sidebar } from './Sidebar.jsx'

const { groups } = buildRegistry(
  [
    { slug: 'base64-encode', title: 'Base64 encode', category: 'encoding', keywords: ['btoa'] },
    { slug: 'base64-decode', title: 'Base64 decode', category: 'encoding' },
    { slug: 'word-counter', title: 'Word counter', category: 'text' },
  ],
  [
    { id: 'encoding', label: 'Encoding and decoding' },
    { id: 'text', label: 'Text utilities' },
  ],
)

function renderSidebar(path = '/') {
  const Stub = createRoutesStub([
    { path: '/', Component: () => <Sidebar groups={groups} /> },
    { path: '/:slug/', Component: () => <Sidebar groups={groups} /> },
  ])
  renderWithTheme(<Stub initialEntries={[path]} />)
}

const linkNames = () => screen.queryAllByRole('link').map((link) => link.textContent)

describe('Sidebar', () => {
  it('lists every tool under its category, with trailing-slash links', () => {
    renderSidebar()
    const encoding = screen.getByRole('region', { name: 'Encoding and decoding' })
    expect(
      within(encoding)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href')),
    ).toEqual(['/base64-decode/', '/base64-encode/'])
    expect(screen.getByRole('region', { name: 'Text utilities' })).toBeInTheDocument()
  })

  it('marks the current page', () => {
    renderSidebar('/word-counter/')
    expect(screen.getByRole('link', { name: 'Word counter' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'Base64 encode' })).not.toHaveAttribute('aria-current')
  })

  it('filters by title and keywords, and clears the filter', async () => {
    const user = userEvent.setup()
    renderSidebar()
    const filter = screen.getByRole('textbox', { name: 'Filter tools' })

    await user.type(filter, 'btoa')
    expect(linkNames()).toEqual(['Base64 encode'])
    expect(screen.queryByRole('region', { name: 'Text utilities' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filter' }))
    expect(linkNames()).toHaveLength(3)
  })

  it('says so when nothing matches', async () => {
    const user = userEvent.setup()
    renderSidebar()
    await user.type(screen.getByRole('textbox', { name: 'Filter tools' }), 'zzz')
    expect(linkNames()).toEqual([])
    expect(screen.getByRole('status')).toHaveTextContent('No tools match “zzz”.')
  })
})
