import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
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

// The extra link stands for arriving at a tool from outside the sidebar, such
// as from search; the button for a page that asks for a category, as the home
// page does.
function Page() {
  const [shown, setShown] = useState(null)
  return (
    <>
      <Sidebar groups={groups} shown={shown} />
      <Link to="/base64-decode/">Jump to Base64 decode</Link>
      <button type="button" onClick={() => setShown({ id: 'text' })}>
        Show text
      </button>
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

// The links that can be seen: a folded category hides its own.
const sidebarLinks = () =>
  screen.queryAllByRole('link').filter((link) => !link.textContent.startsWith('Jump'))
const linkNames = () => sidebarLinks().map((link) => link.textContent)
const toggleOf = (name) => screen.getByRole('button', { name: new RegExp(`^${name}`) })
const scroller = () => document.querySelector('section').parentElement

// The test page has no layout, so the places of the box and of a link are given.
function place(element, top, bottom) {
  element.getBoundingClientRect = () => ({ top, bottom })
}

describe('Sidebar', () => {
  it('lists every tool under its category, with trailing-slash links', () => {
    renderSidebar()
    const encoding = screen.getByRole('region', { name: 'Encoding and decoding' })
    expect(
      within(encoding)
        .getAllByRole('link', { hidden: true })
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
    expect(screen.getByRole('link', { name: 'Base64 encode', hidden: true })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('filters by title and keywords, and clears the filter', async () => {
    const user = userEvent.setup()
    renderSidebar('/word-counter/')
    const filter = screen.getByRole('textbox', { name: 'Filter tools' })

    await user.type(filter, 'btoa')
    expect(linkNames()).toEqual(['Base64 encode'])
    expect(screen.queryByRole('region', { name: 'Text utilities' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filter' }))
    expect(linkNames()).toEqual(['Word counter'])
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

  it('starts with every category folded where the page is not a tool', () => {
    renderSidebar()
    expect(toggleOf('Encoding and decoding')).toHaveAttribute('aria-expanded', 'false')
    expect(toggleOf('Text utilities')).toHaveAttribute('aria-expanded', 'false')
    expect(linkNames()).toEqual([])
    // Folded links stay in the page, only hidden.
    expect(screen.getByText('Base64 encode')).toBeInTheDocument()
  })

  it('starts with only the category of the tool on the page open', () => {
    renderSidebar('/base64-encode/')
    expect(toggleOf('Encoding and decoding')).toHaveAttribute('aria-expanded', 'true')
    expect(toggleOf('Text utilities')).toHaveAttribute('aria-expanded', 'false')
    expect(linkNames()).toEqual(['Base64 decode', 'Base64 encode'])
  })

  it('unfolds and folds a category', async () => {
    const user = userEvent.setup()
    renderSidebar()
    const toggle = toggleOf('Encoding and decoding')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(linkNames()).toEqual(['Base64 decode', 'Base64 encode'])

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(linkNames()).toEqual([])
    expect(document.getElementById(toggle.getAttribute('aria-controls'))).not.toBeVisible()
  })

  it('shows matches in a folded category while filtering, then folds it again', async () => {
    const user = userEvent.setup()
    renderSidebar()

    await user.type(screen.getByRole('textbox', { name: 'Filter tools' }), 'btoa')
    expect(linkNames()).toEqual(['Base64 encode'])
    expect(screen.getByRole('region', { name: 'Encoding and decoding' })).toHaveTextContent(
      '1 tool',
    )
    expect(screen.queryByRole('button', { name: /^Encoding/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filter' }))
    expect(toggleOf('Encoding and decoding')).toHaveAttribute('aria-expanded', 'false')
    expect(linkNames()).toEqual([])
  })

  it('opens a folded category when one of its tools is opened', async () => {
    const user = userEvent.setup()
    renderSidebar('/word-counter/')
    await user.click(toggleOf('Text utilities'))
    expect(linkNames()).toEqual([])

    await user.click(screen.getByRole('link', { name: 'Jump to Base64 decode' }))
    expect(toggleOf('Encoding and decoding')).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: 'Base64 decode' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    // What was folded by hand stays folded.
    expect(toggleOf('Text utilities')).toHaveAttribute('aria-expanded', 'false')
  })

  it('leaves open what the visitor opened when another tool is opened', async () => {
    const user = userEvent.setup()
    renderSidebar('/word-counter/')
    await user.click(screen.getByRole('link', { name: 'Jump to Base64 decode' }))
    expect(toggleOf('Text utilities')).toHaveAttribute('aria-expanded', 'true')
    expect(toggleOf('Encoding and decoding')).toHaveAttribute('aria-expanded', 'true')
  })

  it('brings the marked link into view when a tool is opened from elsewhere', async () => {
    const user = userEvent.setup()
    renderSidebar('/word-counter/')
    place(scroller(), 100, 500)
    place(screen.getByRole('link', { name: 'Base64 decode', hidden: true }), 1285, 1315)

    await user.click(screen.getByRole('link', { name: 'Jump to Base64 decode' }))
    expect(scroller().scrollTop).toBe(1000)
  })

  it('does not move the list when the marked link is in view', async () => {
    const user = userEvent.setup()
    renderSidebar('/word-counter/')
    place(scroller(), 100, 500)
    place(screen.getByRole('link', { name: 'Base64 decode', hidden: true }), 200, 230)

    await user.click(screen.getByRole('link', { name: 'Jump to Base64 decode' }))
    expect(scroller().scrollTop).toBe(0)
  })

  it('unfolds a category the page asks for, at the top of the list and with the focus', async () => {
    const user = userEvent.setup()
    renderSidebar()
    await user.type(screen.getByRole('textbox', { name: 'Filter tools' }), 'btoa')
    place(scroller(), 100, 500)
    // The heading is a button again once the filter is cleared; its place is
    // that of every button here.
    const real = HTMLButtonElement.prototype.getBoundingClientRect
    HTMLButtonElement.prototype.getBoundingClientRect = () => ({ top: 340, bottom: 370 })

    await user.click(screen.getByRole('button', { name: 'Show text' }))
    HTMLButtonElement.prototype.getBoundingClientRect = real

    expect(screen.getByRole('textbox', { name: 'Filter tools' })).toHaveValue('')
    expect(toggleOf('Text utilities')).toHaveAttribute('aria-expanded', 'true')
    expect(toggleOf('Text utilities')).toHaveFocus()
    expect(toggleOf('Encoding and decoding')).toHaveAttribute('aria-expanded', 'false')
    expect(scroller().scrollTop).toBe(240)
    expect(linkNames()).toEqual(['Word counter'])
  })
})
