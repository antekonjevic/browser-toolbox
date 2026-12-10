import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRoutesStub } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../tests/render.jsx'
import { groups, tools } from '#site/all-tools.js'
import { SITE_DESCRIPTION } from '#site/config.js'
import { ShowCategory } from '#site/Sidebar.jsx'
import Home, { meta } from './home.jsx'

describe('home page', () => {
  it('shows the site name, the description and the search button', () => {
    const Stub = createRoutesStub([{ path: '/', Component: Home }])
    renderWithTheme(<Stub />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Toolbox')
    expect(screen.getByText(SITE_DESCRIPTION)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Find a tool' })).toBeInTheDocument()
  })

  it('says how many tools there are, and promises nothing about working offline', () => {
    const Stub = createRoutesStub([{ path: '/', Component: Home }])
    renderWithTheme(<Stub />)
    expect(
      screen.getByText(
        `${tools.length} tools in ${groups.length} categories, all free. To use them without a connection, switch on offline use at the bottom of the page.`,
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/offline-ready/)).not.toBeInTheDocument()
  })

  it('shows every category with three of its tools', () => {
    const Stub = createRoutesStub([{ path: '/', Component: Home }])
    renderWithTheme(<Stub />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((one) => one.textContent)).toEqual(
      groups.map((group) => group.label),
    )
    const hashes = within(screen.getByRole('region', { name: 'Hashes and checksums' }))
    expect(hashes.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/sha256-hash-generator/',
      '/md5-hash-generator/',
      '/file-hash-generator/',
    ])
    expect(hashes.getByRole('link', { name: 'SHA-256 hash generator' })).toBeInTheDocument()
  })

  it('asks for a category to be shown in the tool list', async () => {
    const user = userEvent.setup()
    const showCategory = vi.fn()
    const Stub = createRoutesStub([{ path: '/', Component: Home }])
    renderWithTheme(
      <ShowCategory value={showCategory}>
        <Stub />
      </ShowCategory>,
    )
    const count = groups.find((group) => group.id === 'audio').tools.length
    const button = screen.getByRole('button', { name: `All ${count} tools in Audio` })
    expect(button).toHaveTextContent(`All ${count} tools`)
    await user.click(button)
    expect(showCategory).toHaveBeenCalledWith('audio')
  })

  it('has the home page title, canonical URL and structured data', () => {
    const tags = meta()
    expect(tags[0]).toEqual({ title: 'Toolbox' })
    expect(tags).toContainEqual({
      tagName: 'link',
      rel: 'canonical',
      href: 'https://toolbox.konjevicante.com/',
    })
    expect(tags.at(-1)['script:ld+json']['@type']).toBe('WebSite')
  })
})
