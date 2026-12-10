import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import KeycodeViewer from './View.jsx'

const area = () => document.querySelector('[data-capture]')
const shown = (id) => document.querySelector(`[data-output="${id}"]`)

describe('KeycodeViewer', () => {
  it('shows the values of the key that was pressed', () => {
    renderWithTheme(<KeycodeViewer />)
    expect(screen.getByText('Click here, then press any key.')).toBeInTheDocument()
    expect(shown('key')).toHaveTextContent('—')
    fireEvent.focus(area())
    expect(screen.getByText(/Press any key/)).toBeInTheDocument()

    const taken = !fireEvent.keyDown(area(), {
      key: 'a',
      code: 'KeyA',
      keyCode: 65,
      shiftKey: true,
    })
    expect(taken).toBe(true)
    expect(shown('pressed')).toHaveTextContent('a')
    expect(shown('key')).toHaveTextContent('a')
    expect(shown('code')).toHaveTextContent('KeyA')
    expect(shown('keyCode')).toHaveTextContent('65')
    expect(shown('location')).toHaveTextContent('0 (Standard)')
    expect(shown('modifiers')).toHaveTextContent('Shift')
    expect(screen.getByRole('textbox', { name: 'Test for this key in code' }).value).toContain(
      "if (event.shiftKey && event.key === 'a') {",
    )
    fireEvent.blur(area())
    expect(screen.getByText('Click here, then press any key.')).toBeInTheDocument()
  })

  it('lets Tab and the shortcuts of the browser through', () => {
    renderWithTheme(<KeycodeViewer />)
    expect(fireEvent.keyDown(area(), { key: 'Tab', code: 'Tab', keyCode: 9 })).toBe(true)
    expect(shown('key')).toHaveTextContent('Tab')
    expect(fireEvent.keyDown(area(), { key: 'r', code: 'KeyR', keyCode: 82, ctrlKey: true })).toBe(
      true,
    )
    expect(fireEvent.keyDown(area(), { key: 'r', code: 'KeyR', keyCode: 82, metaKey: true })).toBe(
      true,
    )
  })

  it('lists the keys pressed before, the newest first, and keeps eight', () => {
    renderWithTheme(<KeycodeViewer />)
    expect(shown('history')).toBeNull()
    for (const letter of 'abcdefghijk') {
      fireEvent.keyDown(area(), { key: letter, code: `Key${letter.toUpperCase()}`, keyCode: 0 })
    }
    fireEvent.keyDown(area(), { key: 'Unidentified', code: '', keyCode: 229 })
    const rows = [...shown('history').querySelectorAll('tbody tr')]
    expect(rows).toHaveLength(7)
    expect(rows[0]).toHaveTextContent('kKeyK0—')
    expect(shown('pressed')).toHaveTextContent('Unidentified')
    expect(shown('code')).toHaveTextContent('—')
  })
})
