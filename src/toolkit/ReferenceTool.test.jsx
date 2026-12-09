import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { ReferenceTool } from './ReferenceTool.jsx'

const tool = {
  noun: 'commands',
  filterHint: 'A word or a command',
  columns: [
    { id: 'task', label: 'To do this' },
    { id: 'command', label: 'Run', mono: true },
  ],
  entries: [
    { task: 'Make a branch', command: 'git switch -c name', group: 'Branches' },
    { task: 'Delete a branch', command: 'git branch -d name', group: 'Branches' },
    { task: 'Save work for later', command: 'git stash', group: 'Stash' },
    { task: 'See the version', command: 'git --version' },
  ],
}
const entries = () => [...document.querySelectorAll('tr[data-entry]')]
const groups = () => [...document.querySelectorAll('tr[data-group]')].map((row) => row.textContent)
const filter = (value) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'Filter' }), { target: { value } })

describe('ReferenceTool', () => {
  it('lists every entry under its group', () => {
    renderWithTheme(<ReferenceTool tool={tool} meta={{ title: 'Git commands' }} />)
    expect(screen.getByRole('region', { name: 'Git commands' })).toBeInTheDocument()
    expect(screen.getByText('A word or a command')).toBeInTheDocument()
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'To do this',
      'Run',
      'Branches',
      'Stash',
    ])
    expect(entries()).toHaveLength(4)
    expect(groups()).toEqual(['Branches', 'Stash'])
    expect(entries()[0]).toHaveTextContent('Make a branchgit switch -c name')
    expect(screen.getByText('All 4 commands')).toBeInTheDocument()
  })

  it('filters as the user types, and keeps the group headings of what is left', () => {
    renderWithTheme(<ReferenceTool tool={tool} />)
    expect(screen.getByRole('region', { name: 'Reference table' })).toBeInTheDocument()
    filter('branch')
    expect(entries()).toHaveLength(2)
    expect(groups()).toEqual(['Branches'])
    expect(screen.getByText('2 of 4 commands')).toBeInTheDocument()
    filter('stash')
    expect(groups()).toEqual(['Stash'])
    filter('nothing like this')
    expect(entries()).toHaveLength(0)
    expect(groups()).toEqual([])
    expect(screen.getByText('0 of 4 commands')).toBeInTheDocument()
  })
})
