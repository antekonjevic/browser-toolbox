import { createEvent, fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../tests/render.jsx'
import { FileDrop } from './FileDrop.jsx'

const file = new File(['hi'], 'hi.txt', { type: 'text/plain' })
const zone = () => document.querySelector('[data-file-drop]')

// jsdom leaves relatedTarget out of drag events, so it is set by hand.
function dragLeave(target) {
  const event = createEvent.dragLeave(zone())
  Object.defineProperty(event, 'relatedTarget', { value: target })
  fireEvent(zone(), event)
}

describe('FileDrop', () => {
  it('takes a chosen file', () => {
    const onFile = vi.fn()
    renderWithTheme(<FileDrop onFile={onFile} hint="Drop it" buttonLabel="Pick" accept="text/*" />)
    expect(screen.getByText('Drop it')).toBeInTheDocument()
    const input = document.querySelector('input[type="file"]')
    expect(input).toHaveAttribute('accept', 'text/*')
    // The input is hidden (the button opens it), so the choice is made on it directly.
    fireEvent.change(input, { target: { files: [] } })
    expect(onFile).not.toHaveBeenCalled()
    fireEvent.change(input, { target: { files: [file] } })
    expect(onFile).toHaveBeenCalledWith(file)
  })

  it('takes a dropped file and shows when one is dragged over', () => {
    const onFile = vi.fn()
    renderWithTheme(<FileDrop onFile={onFile} hint="Drop it" />)
    fireEvent.dragOver(zone())
    expect(zone()).toHaveAttribute('data-dragging')
    // Onto a child: still dragging. Out of the area: not.
    dragLeave(screen.getByText('Drop it'))
    expect(zone()).toHaveAttribute('data-dragging')
    dragLeave(document.body)
    expect(zone()).not.toHaveAttribute('data-dragging')

    fireEvent.drop(zone(), { dataTransfer: { files: [] } })
    expect(onFile).not.toHaveBeenCalled()
    fireEvent.dragOver(zone())
    fireEvent.drop(zone(), { dataTransfer: { files: [file] } })
    expect(onFile).toHaveBeenCalledWith(file)
    expect(zone()).not.toHaveAttribute('data-dragging')
  })

  it('takes pasted files only when asked to', () => {
    const onFile = vi.fn()
    const { unmount } = renderWithTheme(<FileDrop onFile={onFile} hint="Drop it" />)
    fireEvent.paste(document, { clipboardData: { files: [file] } })
    expect(onFile).not.toHaveBeenCalled()
    unmount()

    renderWithTheme(<FileDrop onFile={onFile} hint="Drop it" acceptPaste />)
    fireEvent.paste(document, { clipboardData: { files: [] } })
    expect(onFile).not.toHaveBeenCalled()
    fireEvent.paste(document, { clipboardData: { files: [file] } })
    expect(onFile).toHaveBeenCalledWith(file)
  })
})
