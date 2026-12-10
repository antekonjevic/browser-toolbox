import { act, fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import KeyboardTest from './View.jsx'

const area = () => document.querySelector('[data-capture]')
const shown = (id) => document.querySelector(`[data-output="${id}"]`)
const stateOf = (code) => document.querySelector(`[data-code="${code}"]`).dataset.state
const left = () => screen.getByRole('textbox', { name: 'Keys still to press' }).value

describe('KeyboardTest', () => {
  it('draws every key, none of them pressed', () => {
    renderWithTheme(<KeyboardTest />)
    expect(document.querySelectorAll('[data-code]')).toHaveLength(104)
    expect(document.querySelectorAll('[data-state="new"]')).toHaveLength(104)
    expect(screen.getByText('Click the keyboard, then press every key.')).toBeInTheDocument()
    expect(shown('key')).toHaveTextContent('—')
    expect(shown('tested')).toHaveTextContent('0 of 104')
    expect(left()).toMatch(/^Not pressed yet \(104\): Escape, /)
  })

  it('marks a key while it is held and after it was pressed', () => {
    renderWithTheme(<KeyboardTest />)
    fireEvent.focus(area())
    expect(screen.getByText(/Press every key/)).toBeInTheDocument()

    const taken = !fireEvent.keyDown(area(), { key: 'A', code: 'KeyA', shiftKey: true })
    expect(taken).toBe(true)
    expect(stateOf('KeyA')).toBe('held')
    fireEvent.keyDown(area(), { key: 'Shift', code: 'ShiftLeft' })
    expect(shown('held')).toHaveTextContent('2')
    expect(shown('most')).toHaveTextContent('2')

    fireEvent.keyUp(area(), { key: 'A', code: 'KeyA' })
    expect(stateOf('KeyA')).toBe('seen')
    expect(stateOf('ShiftLeft')).toBe('held')
    expect(stateOf('ShiftRight')).toBe('new')
    expect(shown('key')).toHaveTextContent('Shift')
    expect(shown('code')).toHaveTextContent('ShiftLeft')
    expect(shown('held')).toHaveTextContent('1')
    expect(shown('tested')).toHaveTextContent('2 of 104')
    expect(left()).not.toContain('KeyA,')
  })

  it('lets Tab and the shortcuts of the browser through', () => {
    renderWithTheme(<KeyboardTest />)
    expect(fireEvent.keyDown(area(), { key: 'Tab', code: 'Tab' })).toBe(true)
    expect(stateOf('Tab')).toBe('held')
    expect(fireEvent.keyDown(area(), { key: 'r', code: 'KeyR', ctrlKey: true })).toBe(true)
    expect(fireEvent.keyDown(area(), { key: 'r', code: 'KeyR', metaKey: true })).toBe(true)
    expect(fireEvent.keyDown(area(), { key: 'F5', code: 'F5' })).toBe(false)
  })

  it('lets every key go when the keyboard goes elsewhere', () => {
    renderWithTheme(<KeyboardTest />)
    fireEvent.focus(area())
    fireEvent.keyDown(area(), { key: 'Tab', code: 'Tab' })
    fireEvent.blur(area())
    expect(stateOf('Tab')).toBe('seen')
    expect(screen.getByText('Click the keyboard, then press every key.')).toBeInTheDocument()

    fireEvent.keyDown(area(), { key: 'Alt', code: 'AltLeft' })
    expect(stateOf('AltLeft')).toBe('held')
    act(() => window.dispatchEvent(new Event('blur')))
    expect(stateOf('AltLeft')).toBe('seen')
    expect(shown('held')).toHaveTextContent('0')
  })

  it('starts again', () => {
    renderWithTheme(<KeyboardTest />)
    fireEvent.keyDown(area(), { key: 'a', code: 'KeyA' })
    fireEvent.keyDown(area(), { key: '<', code: 'IntlBackslash' })
    expect(left()).toContain('Other keys pressed: IntlBackslash')
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }))
    expect(shown('tested')).toHaveTextContent('0 of 104')
    expect(stateOf('KeyA')).toBe('new')
    expect(shown('key')).toHaveTextContent('—')
  })
})
