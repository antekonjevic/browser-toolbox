import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRoutesStub, Link } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { buildRegistry } from './registry.js'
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

// The extra link stands for arriving at a tool from outside the sidebar, such as from search.
function Page() {
  return (
    <>
      <Sidebar groups={groups} />
      <Link to="/base64-decode/">Jump to Base64 decode</Link>
    </>
  )
}

function renderSidebar(path = '/') {
  const Stub = createRoutesStub([
    { path: '/', Component: Page },
    { path: '/:slug/', Component: Page },
  ])
  renderWithTheme(<Stub initialEntries={[path]} />)
}

const sidebarLinks = () =>
  screen.queryAllByRole('link').filter((link) => !link.textContent.startsWith('Jump'))
const linkNames = () => sidebarLinks().map((link) => link.textContent)
const toggleOf = (name) => screen.getByRole('button', { name: new RegExp(`^${name}`) })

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

  it('shows how many tools each category has', () => {
    renderSidebar()
    expect(toggleOf('Encoding and decoding')).toHaveAccessibleName('Encoding and decoding 2 tools')
    expect(toggleOf('Text utilities')).toHaveAccessibleName('Text utilities 1 tool')
  })

  it('starts with every category open, and folds and unfolds one', async () => {
    const user = userEvent.setup()
    renderSidebar()
    const toggle = toggleOf('Encoding and decoding')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(toggleOf('Text utilities')).toHaveAttribute('aria-expanded', 'true')
    expect(linkNames()).toHaveLength(3)

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(linkNames()).toEqual(['Word counter'])
    // Folded links stay in the page, only hidden.
    expect(document.getElementById(toggle.getAttribute('aria-controls'))).not.toBeVisible()
    expect(screen.getByText('Base64 encode')).toBeInTheDocument()

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(linkNames()).toHaveLength(3)
  })

  it('shows matches in a folded category while filtering, then folds it again', async () => {
    const user = userEvent.setup()
    renderSidebar()
    await user.click(toggleOf('Encoding and decoding'))

    await user.type(screen.getByRole('textbox', { name: 'Filter tools' }), 'btoa')
    expect(linkNames()).toEqual(['Base64 encode'])
    expect(screen.getByRole('region', { name: 'Encoding and decoding' })).toHaveTextContent(
      '1 tool',
    )
    expect(screen.queryByRole('button', { name: /^Encoding/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filter' }))
    expect(toggleOf('Encoding and decoding')).toHaveAttribute('aria-expanded', 'false')
    expect(linkNames()).toEqual(['Word counter'])
  })

  it('opens a folded category when one of its tools is opened', async () => {
    const user = userEvent.setup()
    renderSidebar('/word-counter/')
    await user.click(toggleOf('Encoding and decoding'))
    await user.click(toggleOf('Text utilities'))
    expect(linkNames()).toEqual([])

    await user.click(screen.getByRole('link', { name: 'Jump to Base64 decode' }))
    expect(toggleOf('Encoding and decoding')).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: 'Base64 decode' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    // Other folded categories stay folded.
    expect(toggleOf('Text utilities')).toHaveAttribute('aria-expanded', 'false')
  })

  it('leaves the folding alone when the new page is in an open category or is not a tool', async () => {
    const user = userEvent.setup()
    renderSidebar('/word-counter/')
    await user.click(toggleOf('Text utilities'))
    await user.click(screen.getByRole('link', { name: 'Jump to Base64 decode' }))
    expect(toggleOf('Text utilities')).toHaveAttribute('aria-expanded', 'false')
    expect(toggleOf('Encoding and decoding')).toHaveAttribute('aria-expanded', 'true')
  })
})
