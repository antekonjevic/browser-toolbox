import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import JsonPathTester from './View.jsx'

const type = (name, value) =>
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })
const count = () => document.querySelector('[data-output="count"]')

describe('JsonPathTester', () => {
  it('runs the example query', async () => {
    renderWithTheme(<JsonPathTester />)
    expect(count()).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    expect(await screen.findByText('2 matches.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Values' })).toHaveValue(
      '[\n  "Sayings of the Century",\n  "Moby Dick"\n]',
    )
    expect(screen.getByRole('textbox', { name: 'Paths' })).toHaveValue(
      "$['store']['book'][0]['title']\n$['store']['book'][2]['title']",
    )
    expect(screen.getByRole('table')).toHaveTextContent('$..price')
  })

  it('counts one or no matches and shows errors', async () => {
    renderWithTheme(<JsonPathTester />)
    type('JSON', '{"a": 1}')
    expect(await screen.findByText('1 match.')).toBeInTheDocument()
    type('JSONPath query', '$.b')
    expect(await screen.findByText('No matches.')).toBeInTheDocument()
    type('JSONPath query', '$.')
    expect(await screen.findByText(/^JSONPath column 3: /)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Values' })).toHaveValue('')
  })
})
