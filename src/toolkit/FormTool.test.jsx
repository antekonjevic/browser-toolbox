import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { ToolError } from './tool-error.js'
import { FormTool, formStatus } from './FormTool.jsx'

const box = (name) => screen.getByRole('textbox', { name })

const greeting = {
  outputLabel: 'Greeting',
  fields: [
    { id: 'name', type: 'text', label: 'Name', default: '', required: true },
    { id: 'times', type: 'number', label: 'Times', default: 1, min: 1, max: 5, integer: true },
    { id: 'loud', type: 'switch', label: 'Loud', default: false },
    {
      id: 'mark',
      type: 'text',
      label: 'Mark',
      default: '!',
      show: (values) => values.loud,
    },
    { id: 'gap', type: 'number', label: 'Gap', default: null, optional: true, min: 0 },
  ],
  build({ name, times, loud, mark, gap }) {
    if (name === 'nobody') throw new ToolError('Nobody is not a name.')
    const text = `Hello, ${loud ? name.toUpperCase() + mark : name}`
    return Array(times)
      .fill(text)
      .join(gap === null ? ' ' : ' '.repeat(gap))
  },
  examples: [{ values: { name: 'Ada', times: 2, loud: true }, output: 'Hello, ADA! Hello, ADA!' }],
}

describe('formStatus', () => {
  const state = { name: '', times: '1', loud: false, mark: '!', gap: '' }
  const status = (changes) => formStatus(greeting.fields, { ...state, ...changes })

  it('waits for required fields and for numbers that must be there', () => {
    expect(status({}).ready).toBe(false)
    expect(status({ name: '   ' }).ready).toBe(false)
    expect(status({ name: 'Ada' }).ready).toBe(true)
    expect(status({ name: 'Ada', times: '' }).ready).toBe(false)
    expect(status({ name: 'Ada', times: '9' })).toMatchObject({
      ready: false,
      errors: { times: 'Enter a number from 1 to 5.' },
    })
  })

  it('gives an optional number that is left empty as null', () => {
    expect(status({ name: 'Ada' }).values).toEqual({
      name: 'Ada',
      times: 1,
      loud: false,
      mark: '!',
      gap: null,
    })
    expect(status({ name: 'Ada', gap: '3' }).values.gap).toBe(3)
  })

  it('shows a field only when its condition holds, and ignores hidden ones', () => {
    const ids = (changes) => status(changes).shown.map((field) => field.id)
    expect(ids({})).toEqual(['name', 'times', 'loud', 'gap'])
    expect(ids({ loud: true })).toEqual(['name', 'times', 'loud', 'mark', 'gap'])
    const fields = [
      { id: 'on', type: 'switch', label: 'On', default: false },
      { id: 'size', type: 'number', label: 'Size', default: 1, show: (values) => values.on },
      {
        id: 'tags',
        type: 'chips',
        label: 'Tags',
        default: [],
        data: [],
        required: true,
        show: (values) => values.on,
      },
    ]
    // A hidden field that is empty or wrong does not hold the form up.
    expect(formStatus(fields, { on: false, size: 'x', tags: [] })).toMatchObject({
      ready: true,
      errors: {},
    })
    expect(formStatus(fields, { on: true, size: '2', tags: [] }).ready).toBe(false)
    expect(formStatus(fields, { on: true, size: '2', tags: ['a'] }).ready).toBe(true)
  })
})

describe('FormTool', () => {
  it('waits without an error, then shows the result as the form is filled in', async () => {
    renderWithTheme(<FormTool tool={greeting} />)
    expect(box('Greeting')).toHaveValue('')
    expect(document.querySelector('[data-tool-error]')).toBeNull()
    await userEvent.type(box('Name'), 'Ada')
    await vi.waitFor(() => expect(box('Greeting')).toHaveValue('Hello, Ada'))

    expect(screen.queryByRole('textbox', { name: 'Mark' })).toBeNull()
    await userEvent.click(screen.getByRole('switch', { name: 'Loud' }))
    await vi.waitFor(() => expect(box('Greeting')).toHaveValue('Hello, ADA!'))
    await userEvent.type(box('Mark'), '?')
    await userEvent.type(box('Gap'), '3')
    await userEvent.type(box('Times'), '{Backspace}2')
    await vi.waitFor(() => expect(box('Greeting')).toHaveValue('Hello, ADA!?   Hello, ADA!?'))
  })

  it('shows what is wrong with a field or with the values together', async () => {
    renderWithTheme(<FormTool tool={greeting} />)
    await userEvent.type(box('Name'), 'nobody')
    expect(await screen.findByText('Nobody is not a name.')).toBeInTheDocument()
    expect(box('Greeting')).toHaveValue('')

    await userEvent.type(box('Name'), '!')
    await vi.waitFor(() => expect(box('Greeting')).toHaveValue('Hello, nobody!'))
    await userEvent.type(box('Times'), '7')
    expect(await screen.findByText('Enter a number from 1 to 5.')).toBeInTheDocument()
    expect(box('Greeting')).toHaveValue('')
  })

  it('loads its example, described by its values', async () => {
    renderWithTheme(<FormTool tool={greeting} />)
    expect(screen.getByText('Name: Ada, Times: 2, Loud: on')).toBeInTheDocument()
    expect(screen.getByText('Hello, ADA! Hello, ADA!')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    expect(box('Name')).toHaveValue('Ada')
    await vi.waitFor(() => expect(box('Greeting')).toHaveValue('Hello, ADA! Hello, ADA!'))
  })

  it('has no example block and no button to run again unless the tool has them', async () => {
    renderWithTheme(<FormTool tool={{ fields: [], build: () => 'done' }} />)
    await vi.waitFor(() => expect(box('Output')).toHaveValue('done'))
    expect(screen.queryByRole('heading', { name: 'Example' })).toBeNull()
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Copy'])
  })

  describe('with randomness and time', () => {
    const lottery = {
      again: 'Draw again',
      fields: [{ id: 'sides', type: 'number', label: 'Sides', default: 1000000, min: 2 }],
      build: ({ sides }, random, now) => `${random.int(sides)} at ${now.toISOString()}`,
      examples: [
        { values: { sides: 6 }, seed: 7, now: '2026-01-01T00:00:00Z', pattern: /^\d at / },
      ],
    }

    it('draws with real randomness at the current time, and again on request', async () => {
      renderWithTheme(<FormTool tool={lottery} />)
      await vi.waitFor(() => expect(box('Output').value).toMatch(/^\d+ at \d{4}-/))
      const first = box('Output').value
      expect(Math.abs(new Date(first.split(' at ')[1]) - Date.now())).toBeLessThan(5000)
      await userEvent.click(screen.getByRole('button', { name: 'Draw again' }))
      await vi.waitFor(() => expect(box('Output')).not.toHaveValue(first))
    })

    it('fixes both for the example, until the form is edited', async () => {
      renderWithTheme(<FormTool tool={lottery} />)
      await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
      await vi.waitFor(() =>
        expect(box('Output').value).toMatch(/^\d at 2026-01-01T00:00:00.000Z$/),
      )
      const shown = box('Output').value

      // The same example gives the same draw.
      await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
      await act(() => Promise.resolve())
      expect(box('Output')).toHaveValue(shown)

      await userEvent.type(box('Sides'), '000000')
      await vi.waitFor(() => expect(box('Output').value).not.toContain('2026-01-01T00:00:00.000Z'))
    })

    it('disables the button while the form waits', async () => {
      renderWithTheme(<FormTool tool={lottery} />)
      await userEvent.clear(box('Sides'))
      expect(screen.getByRole('button', { name: 'Draw again' })).toBeDisabled()
      expect(box('Output')).toHaveValue('')
    })

    it('offers the button only with the settings that use randomness', async () => {
      const draw = {
        again: ({ shuffled }) => shuffled && 'Shuffle again',
        fields: [{ id: 'shuffled', type: 'switch', label: 'Shuffled', default: false }],
        build: ({ shuffled }, random) => (shuffled ? `drew ${random.int(1000000)}` : 'in order'),
      }
      renderWithTheme(<FormTool tool={draw} />)
      await vi.waitFor(() => expect(box('Output')).toHaveValue('in order'))
      expect(screen.queryByRole('button', { name: 'Shuffle again' })).toBeNull()
      await userEvent.click(screen.getByRole('switch', { name: 'Shuffled' }))
      await vi.waitFor(() => expect(box('Output').value).toMatch(/^drew \d+$/))
      const first = box('Output').value
      await userEvent.click(screen.getByRole('button', { name: 'Shuffle again' }))
      await vi.waitFor(() => expect(box('Output')).not.toHaveValue(first))
    })
  })

  describe('with its own way of showing a result', () => {
    const tool = {
      again: 'Again',
      fields: [{ id: 'word', type: 'text', label: 'Word', default: '', required: true }],
      build: ({ word }) => ({ letters: word.length }),
      examples: [
        { values: { word: 'four' }, output: { letters: 4 }, note: 'A word of four letters.' },
      ],
    }
    const render = () =>
      renderWithTheme(
        <FormTool tool={tool}>
          {(result, values) => (
            <p data-testid="own">{result ? `${values.word}: ${result.letters}` : 'Nothing yet'}</p>
          )}
        </FormTool>,
      )

    it('hands the result and the values to the tool, and nothing while it waits', async () => {
      render()
      expect(screen.getByTestId('own')).toHaveTextContent('Nothing yet')
      expect(screen.queryByRole('textbox', { name: 'Output' })).toBeNull()
      await userEvent.type(box('Word'), 'seven')
      await vi.waitFor(() => expect(screen.getByTestId('own')).toHaveTextContent('seven: 5'))
      expect(screen.getByRole('button', { name: 'Again' })).toBeEnabled()
      await userEvent.clear(box('Word'))
      expect(screen.getByTestId('own')).toHaveTextContent('Nothing yet')
    })

    it('describes the example with its note, and shows no sample of the output', () => {
      render()
      expect(screen.getByText('A word of four letters.')).toBeInTheDocument()
      expect(screen.queryByText(/Word: four/)).toBeNull()
    })
  })

  it('draws a field type of the tool with the component given for it', async () => {
    const Stars = ({ field, value, onChange }) => (
      <button onClick={() => onChange(value + 1)}>
        {field.label}: {value}
      </button>
    )
    const tool = {
      fields: [{ id: 'stars', type: 'items', label: 'Stars', default: 1 }],
      build: ({ stars }) => '★'.repeat(stars),
    }
    renderWithTheme(<FormTool tool={tool} fieldTypes={{ items: Stars }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Stars: 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Stars: 2' }))
    await vi.waitFor(() => expect(box('Output')).toHaveValue('★★★'))
  })
})
