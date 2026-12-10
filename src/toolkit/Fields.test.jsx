import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { Fields, describeSettings } from './Fields.jsx'

const fields = [
  { id: 'on', type: 'switch', label: 'Enabled', default: false },
  {
    id: 'pick',
    type: 'select',
    label: 'Pick',
    default: 'a',
    data: [
      { value: 'a', label: 'Apple' },
      { value: 'b', label: 'Banana' },
    ],
  },
  {
    id: 'mode',
    type: 'segmented',
    label: 'Mode',
    default: 'x',
    data: [
      { value: 'x', label: 'X mode' },
      { value: 'y', label: 'Y mode' },
    ],
  },
  { id: 'size', type: 'number', label: 'Size', default: 16, suffix: 'px' },
  { id: 'name', type: 'text', label: 'Name', default: '' },
]
const state = { on: false, pick: 'a', mode: 'x', size: '16', name: '' }

describe('a row of choices', () => {
  // The test page has no layout: the widths are given, and the browser's
  // notice of a changed size is sent by hand.
  function renderChoices({ row, room }) {
    const sizes = { row, room }
    // The control keeps observers of its own; all are told.
    const observers = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback) {
          observers.push(callback)
        }
        observe() {}
        disconnect() {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => sizes.row)
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => sizes.room)
    const mode = fields.filter((field) => field.id === 'mode')
    renderWithTheme(<Fields fields={mode} state={state} onChange={vi.fn()} />)
    return {
      control: () => screen.getByRole('radiogroup', { name: 'Mode' }),
      resize: (next) => {
        Object.assign(sizes, next)
        act(() => observers.forEach((tell) => tell([])))
      },
    }
  }
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('stands in a row where there is room', () => {
    const { control, resize } = renderChoices({ row: 300, room: 400 })
    resize({})
    expect(control()).toHaveAttribute('data-orientation', 'horizontal')
  })

  it('stands below each other where the row is wider than its place, and goes back', () => {
    const { control, resize } = renderChoices({ row: 300, room: 400 })
    resize({ room: 288 })
    expect(control()).toHaveAttribute('data-orientation', 'vertical')
    // Stacked, the control is narrow: the width of the row is remembered.
    resize({ row: 120 })
    expect(control()).toHaveAttribute('data-orientation', 'vertical')
    resize({ room: 299 })
    expect(control()).toHaveAttribute('data-orientation', 'vertical')
    resize({ room: 300 })
    expect(control()).toHaveAttribute('data-orientation', 'horizontal')
    // In a row again, the row is measured again.
    resize({ row: 310 })
    expect(control()).toHaveAttribute('data-orientation', 'vertical')
  })
})

describe('Fields', () => {
  it('renders every field type with its label, and reports changes', async () => {
    const onChange = vi.fn()
    renderWithTheme(
      <Fields fields={fields} state={state} errors={{ size: 'Too big.' }} onChange={onChange} />,
    )
    await userEvent.click(screen.getByRole('switch', { name: 'Enabled' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...state, on: true })

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Pick' }), 'b')
    expect(onChange).toHaveBeenLastCalledWith({ ...state, pick: 'b' })

    expect(screen.getByRole('radiogroup', { name: 'Mode' })).toBeInTheDocument()
    await userEvent.click(screen.getByText('Y mode'))
    expect(onChange).toHaveBeenLastCalledWith({ ...state, mode: 'y' })

    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'A')
    expect(onChange).toHaveBeenLastCalledWith({ ...state, name: 'A' })

    expect(screen.getByRole('textbox', { name: 'Size' })).toHaveAttribute('inputmode', 'decimal')
    expect(screen.getByText('px')).toBeInTheDocument()
    expect(screen.getByText('Too big.')).toBeInTheDocument()
  })

  it('renders a field of several lines, with its hint', async () => {
    const onChange = vi.fn()
    const list = [
      { id: 'numbers', type: 'textarea', label: 'Numbers', default: '', description: 'One a line' },
      { id: 'more', type: 'textarea', label: 'More', default: '', rows: 2, placeholder: '1 2 3' },
    ]
    renderWithTheme(<Fields fields={list} state={{ numbers: '1', more: '' }} onChange={onChange} />)
    const box = screen.getByRole('textbox', { name: 'Numbers' })
    expect(box.tagName).toBe('TEXTAREA')
    expect(box).toHaveAccessibleDescription('One a line')
    expect(screen.getByRole('textbox', { name: 'More' })).toHaveAttribute('placeholder', '1 2 3')
    await userEvent.type(box, '{Enter}')
    expect(onChange).toHaveBeenLastCalledWith({ numbers: '1\n', more: '' })
  })

  it('renders dates as the browser\u{2019}s own date inputs', () => {
    const onChange = vi.fn()
    const dates = [
      { id: 'day', type: 'date', label: 'Day', default: '', description: 'Empty: today' },
      { id: 'when', type: 'datetime', label: 'When', default: '' },
    ]
    renderWithTheme(
      <Fields
        fields={dates}
        state={{ day: '2026-01-31', when: '' }}
        errors={{ when: 'Too late.' }}
        onChange={onChange}
      />,
    )
    expect(screen.getByLabelText('Day')).toHaveAttribute('type', 'date')
    expect(screen.getByLabelText('Day')).toHaveValue('2026-01-31')
    expect(screen.getByText('Empty: today')).toBeInTheDocument()
    expect(screen.getByLabelText('When')).toHaveAttribute('type', 'datetime-local')
    expect(screen.getByText('Too late.')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('When'), { target: { value: '2026-01-31T14:30' } })
    expect(onChange).toHaveBeenLastCalledWith({ day: '2026-01-31', when: '2026-01-31T14:30' })
  })

  it('renders nothing without fields', () => {
    const { container } = renderWithTheme(<Fields fields={[]} state={{}} onChange={() => {}} />)
    expect(container.querySelector('input')).toBeNull()
  })
})

describe('describeSettings', () => {
  it('puts settings into words', () => {
    expect(describeSettings(fields, { on: true, pick: 'b', mode: 'y', size: 2, name: 'n' })).toBe(
      'Enabled: on, Pick: Banana, Mode: Y mode, Size: 2px, Name: n',
    )
    expect(describeSettings(fields, { on: false })).toBe('Enabled: off')
    expect(describeSettings(fields)).toBe('')
  })
})
