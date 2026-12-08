import { screen } from '@testing-library/react'
import { createRoutesStub } from 'react-router'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../tests/render.jsx'
import { SITE_DESCRIPTION } from '#site/config.js'
import Home, { meta } from './home.jsx'

describe('home page', () => {
  it('shows the site name, the description and the search button', () => {
    const Stub = createRoutesStub([{ path: '/', Component: Home }])
    renderWithTheme(<Stub />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Toolbox')
    expect(screen.getByText(SITE_DESCRIPTION)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Find a tool' })).toBeInTheDocument()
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
