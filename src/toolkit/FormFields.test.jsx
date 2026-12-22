import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { describeSettings } from './Fields.jsx'
import { initialFieldState } from './fields.js'
import { FormFields } from './FormFields.jsx'

const fields = [
  {
    id: 'title',
    type: 'text',
    label: 'Title',
    default: '',
    placeholder: 'A title',
    description: 'Shown on top.',
  },
  { id: 'body', type: 'textarea', label: 'Body', default: '', placeholder: 'Some text', rows: 2 },
  { id: 'ink', type: 'color', label: 'Ink', default: '#112233', description: 'For the text.' },
  { id: 'when', type: 'datetime', label: 'When', default: '' },
  { id: 'day', type: 'date', label: 'Day', default: '' },
  {
    id: 'tags',
    type: 'chips',
    label: 'Tags',
    default: ['a'],
    data: [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
      { value: 'c', label: 'Gamma' },
    ],
  },
  { id: 'big', type: 'switch', label: 'Big', default: false },
  { id: 'note', type: 'textarea', label: 'Note', default: '', wide: false },
]

/** The form with its state shown as JSON, so that a test can read what a field gives. */
function Form({ errors, types, list = fields }) {
  const [state, setState] = useState(() => initialFieldState(list))
  return (
    <>
      <FormFields fields={list} state={state} errors={errors} onChange={setState} types={types} />
      <output data-testid="state">{JSON.stringify(state)}</output>
    </>
  )
}
const state = () => JSON.parse(screen.getByTestId('state').textContent)

describe('FormFields', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('draws every type of field with its label, and gives what is entered', async () => {
    // Mantine sets the height of a text area only outside its test mode.
    vi.stubEnv('NODE_ENV', 'development')
    renderWithTheme(<Form />)
    await userEvent.type(screen.getByRole('textbox', { name: 'Title' }), 'Hi')
    await userEvent.type(screen.getByRole('textbox', { name: 'Body' }), 'One{Enter}two')
    fireEvent.change(screen.getByLabelText('When'), { target: { value: '2030-01-01T10:30' } })
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '2030-01-02' } })
    await userEvent.click(screen.getByRole('switch', { name: 'Big' }))
    expect(state()).toMatchObject({
      title: 'Hi',
      body: 'One\ntwo',
      when: '2030-01-01T10:30',
      day: '2030-01-02',
      big: true,
    })
    expect(screen.getByLabelText('When')).toHaveAttribute('type', 'datetime-local')
    expect(screen.getByLabelText('Day')).toHaveAttribute('type', 'date')
    expect(screen.getByPlaceholderText('A title')).toBe(
      screen.getByRole('textbox', { name: 'Title' }),
    )
    expect(screen.getByText('Shown on top.')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Some text')).toHaveAttribute('rows', '2')
  })

  it('takes a color as text or from the picker', async () => {
    renderWithTheme(<Form />)
    const text = screen.getByRole('textbox', { name: 'Ink' })
    const picker = screen.getByLabelText('Pick: Ink')
    expect(text).toHaveValue('#112233')
    expect(picker).toHaveValue('#112233')
    expect(screen.getByText('For the text.')).toBeInTheDocument()

    fireEvent.change(picker, { target: { value: '#aabbcc' } })
    expect(state().ink).toBe('#aabbcc')
    expect(text).toHaveValue('#aabbcc')

    // The picker understands six digits only, and shows black for anything else.
    await userEvent.clear(text)
    await userEvent.type(text, '#FA0')
    expect(state().ink).toBe('#FA0')
    expect(picker).toHaveValue('#000000')
    await userEvent.type(text, 'FA0')
    expect(picker).toHaveValue('#fa0fa0')
  })

  it('takes several choices at once as chips', async () => {
    renderWithTheme(<Form />)
    const group = within(screen.getByRole('group', { name: 'Tags' }))
    expect(group.getByRole('checkbox', { name: 'Alpha' })).toBeChecked()
    await userEvent.click(group.getByText('Gamma'))
    expect(state().tags).toEqual(['a', 'c'])
    await userEvent.click(group.getByText('Alpha'))
    expect(state().tags).toEqual(['c'])
    await userEvent.click(group.getByText('Gamma'))
    expect(state().tags).toEqual([])
  })

  it('shows the error of a field beside it', () => {
    renderWithTheme(<Form errors={{ title: 'Too short.', ink: 'Not a color.' }} />)
    expect(screen.getByRole('textbox', { name: 'Title' })).toBeInvalid()
    expect(screen.getByText('Too short.')).toBeInTheDocument()
    expect(screen.getByText('Not a color.')).toBeInTheDocument()
  })

  it('gives long fields the full width, unless a field says otherwise', () => {
    renderWithTheme(<Form />)
    const cell = (name) => screen.getByLabelText(name).closest('[style*="grid-column"]')
    expect(cell('Body')).not.toBeNull()
    expect(screen.getByRole('group', { name: 'Tags' }).parentElement.style.gridColumn).toBe(
      '1 / -1',
    )
    expect(cell('Title')).toBeNull()
    expect(cell('Note')).toBeNull()
  })

  it('leaves a type of the tool to the component given for it', async () => {
    const Rows = ({ field, value, error, onChange }) => (
      <button onClick={() => onChange([...value, value.length])}>
        {field.label}: {value.length} {error}
      </button>
    )
    const list = [{ id: 'rows', type: 'items', label: 'Rows', default: [] }]
    renderWithTheme(<Form list={list} types={{ items: Rows }} errors={{ rows: 'too few' }} />)
    const button = screen.getByRole('button', { name: 'Rows: 0 too few' })
    expect(button.parentElement.style.gridColumn).toBe('1 / -1')
    await userEvent.click(button)
    expect(state().rows).toEqual([0])
  })
})

describe('describeSettings for forms', () => {
  it('names the chosen chips, and shows text as it is', () => {
    expect(describeSettings(fields, { tags: ['a', 'c'], title: 'Hi', big: true })).toBe(
      'Title: Hi, Tags: Alpha + Gamma, Big: on',
    )
    expect(describeSettings(fields, { tags: [] })).toBe('Tags: ')
  })
})
