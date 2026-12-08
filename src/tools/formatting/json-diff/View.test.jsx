import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import JsonDiff from './View.jsx'

const type = (name, value) =>
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })
const summary = () => document.querySelector('[data-output="summary"]')

describe('JsonDiff', () => {
  it('lists the changes in the example and shows them as a JSON Patch', async () => {
    renderWithTheme(<JsonDiff />)
    expect(summary()).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    expect(
      await screen.findByText('4 differences: 2 added, 1 removed, 1 changed.'),
    ).toBeInTheDocument()
    const list = document.querySelector('[data-output="changes"]')
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Changed$.name: "Ada" → "Ada Lovelace"',
      'Removed$.age: 36',
      'Added$.languages[2]: "it"',
      'Added$.address.zip: "W1"',
    ])
    expect(screen.getByRole('button', { name: 'Copy the list of changes' })).toBeEnabled()

    await userEvent.click(screen.getByRole('radio', { name: 'JSON Patch' }))
    expect(screen.getByRole('textbox', { name: 'JSON Patch (RFC 6902)' }).value).toContain(
      '"op": "replace",\n    "path": "/name",\n    "value": "Ada Lovelace"',
    )
  })

  it('says when documents are equal or not readable', async () => {
    renderWithTheme(<JsonDiff />)
    type('Original JSON', '{"a": 1}')
    expect(summary()).toBeNull()
    type('Changed JSON', '{ "a" : 1 }')
    expect(
      await screen.findByText('No differences: the two documents are equal.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'JSON Patch' })).toBeNull()
    type('Changed JSON', '{"a": }')
    expect(await screen.findByText(/^Changed JSON: Line 1, column/)).toBeInTheDocument()
  })

  it('shows the first 500 changes of a long list', async () => {
    renderWithTheme(<JsonDiff />)
    type('Original JSON', JSON.stringify(Array.from({ length: 501 }, (_, i) => i)))
    type('Changed JSON', '[]')
    expect(
      await screen.findByText('…and 1 more. Copy the list to see them all.'),
    ).toBeInTheDocument()
  })
})
