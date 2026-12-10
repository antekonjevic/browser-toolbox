import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import BracketGenerator from './View.jsx'

const sheet = () => screen.getByRole('region', { name: 'Bracket' })
const round = (name) =>
  [...within(sheet()).getByRole('list', { name }).children].map((match) =>
    [...match.children].map((place) => place.textContent).join(' / '),
  )
const printed = () => document.querySelector('body > [data-print-root]')

describe('BracketGenerator', () => {
  it('shows the example bracket, round by round, with a place for the champion', async () => {
    renderWithTheme(<BracketGenerator />)
    expect(screen.queryByRole('region', { name: 'Bracket' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() =>
      expect(round('Quarterfinals')).toEqual([
        'Alice / bye',
        'Dave / Erin',
        'Bob / bye',
        'Carol / Frank',
      ]),
    )
    expect(round('Semifinals')).toEqual(['Alice / ', 'Bob / '])
    expect(round('Final')).toEqual([' / '])
    expect(round('Champion')).toEqual([''])
    expect(within(sheet()).getByRole('heading', { level: 2 })).toHaveTextContent('Club cup')
    expect(screen.getByRole('button', { name: 'Copy bracket' })).toBeEnabled()
    // A seeded bracket cannot be drawn again.
    expect(screen.queryByRole('button', { name: 'Draw again' })).toBeNull()
    await vi.waitFor(() => expect(printed()).not.toBeNull())
    expect(printed().querySelector('style').textContent).toContain('size: A4 landscape')
    expect(printed().querySelectorAll('[data-match]')).toHaveLength(8)
  })

  it('draws the players at random, and again on request', async () => {
    renderWithTheme(<BracketGenerator />)
    const names = Array.from({ length: 16 }, (_, i) => `Team ${i + 1}`)
    await userEvent.click(screen.getByRole('textbox', { name: 'Players or teams (one per line)' }))
    await userEvent.paste(names.join('\n'))
    await vi.waitFor(() => expect(round('Round of 16')).toHaveLength(8))
    expect(within(sheet()).queryByRole('heading')).toBeNull()
    const first = round('Round of 16')
    expect(first.flatMap((match) => match.split(' / ')).toSorted()).toEqual(names.toSorted())
    await userEvent.click(screen.getByRole('button', { name: 'Draw again' }))
    await vi.waitFor(() => expect(round('Round of 16')).not.toEqual(first))

    await userEvent.click(screen.getByText('Seeded as listed'))
    await vi.waitFor(() => expect(round('Round of 16')[0]).toBe('Team 1 / Team 16'))
  })
})
