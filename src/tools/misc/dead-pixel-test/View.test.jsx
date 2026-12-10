import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import DeadPixelTest from './View.jsx'

const box = () => document.querySelector('[data-screen]')
const start = () => screen.getByRole('button', { name: 'Start the test' })

afterEach(() => {
  delete Element.prototype.requestFullscreen
  delete Element.prototype.webkitRequestFullscreen
  delete document.fullscreenElement
  delete document.webkitFullscreenElement
  delete document.exitFullscreen
  delete document.webkitExitFullscreen
})

describe('DeadPixelTest', () => {
  it('says what each color shows, and waits for a start', () => {
    renderWithTheme(<DeadPixelTest />)
    expect(document.querySelectorAll('[data-output="colors"] li')).toHaveLength(6)
    expect(screen.getByText(/Dead pixels: black dots/)).toBeInTheDocument()
    expect(box()).toBeNull()
  })

  it('covers the window where there is no full screen, and goes through the colors', () => {
    renderWithTheme(<DeadPixelTest />)
    fireEvent.click(start())
    expect(box()).toHaveAttribute('data-screen', 'Black')
    expect(box()).toHaveFocus()
    expect(box().style.background).toBe('rgb(0, 0, 0)')
    expect(screen.getByRole('dialog', { name: 'Dead pixel test' })).toBeInTheDocument()
    expect(screen.getByText(/^Black, color 1 of 6\./)).toBeInTheDocument()
    expect(screen.getByText(/Click or press Space for the next color/)).toBeInTheDocument()

    fireEvent.click(box())
    expect(box()).toHaveAttribute('data-screen', 'White')
    // The hint is gone for good, so that nothing lies over the color.
    expect(screen.queryByText(/Click or press Space for the next color/)).toBeNull()
    expect(fireEvent.keyDown(box(), { key: ' ' })).toBe(false)
    expect(box()).toHaveAttribute('data-screen', 'Red')
    fireEvent.keyDown(box(), { key: 'ArrowLeft' })
    fireEvent.keyDown(box(), { key: 'ArrowLeft' })
    expect(box()).toHaveAttribute('data-screen', 'Black')
    expect(screen.queryByText(/Click or press Space for the next color/)).toBeNull()
    // Other keys are left alone.
    expect(fireEvent.keyDown(box(), { key: 'F5' })).toBe(true)
    expect(box()).toHaveAttribute('data-screen', 'Black')
  })

  it('ends after the last color, or with Escape, and gives the focus back', () => {
    renderWithTheme(<DeadPixelTest />)
    fireEvent.click(start())
    for (let i = 0; i < 5; i++) fireEvent.keyDown(box(), { key: 'ArrowRight' })
    expect(box()).toHaveAttribute('data-screen', 'Gray')
    fireEvent.keyDown(box(), { key: 'ArrowRight' })
    expect(box()).toBeNull()
    expect(start()).toHaveFocus()

    fireEvent.click(start())
    expect(screen.getByText(/Click or press Space for the next color/)).toBeInTheDocument()
    fireEvent.keyDown(box(), { key: 'Escape' })
    expect(box()).toBeNull()
  })

  it('fills the screen where the browser can, and ends when the full screen is left', async () => {
    const changed = () => act(() => document.dispatchEvent(new Event('fullscreenchange')))
    const request = vi.fn(function request() {
      document.fullscreenElement = this
      return Promise.resolve()
    })
    Element.prototype.requestFullscreen = request
    document.exitFullscreen = vi.fn(() => {
      document.fullscreenElement = null
      return Promise.resolve()
    })
    renderWithTheme(<DeadPixelTest />)
    fireEvent.click(start())
    changed()
    expect(request).toHaveBeenCalledOnce()
    expect(request.mock.contexts[0]).toBe(box())

    // Escape leaves the full screen without a key for the page.
    document.fullscreenElement = null
    changed()
    expect(box()).toBeNull()
    expect(start()).toHaveFocus()

    // Ending the test leaves the full screen, and the focus goes back once it is left:
    // a browser does not let it out before.
    fireEvent.click(start())
    changed()
    fireEvent.keyDown(box(), { key: 'Escape' })
    expect(document.exitFullscreen).toHaveBeenCalledOnce()
    expect(box()).toBeNull()
    document.body.focus()
    start().blur()
    changed()
    expect(start()).toHaveFocus()
  })

  it('leaves the focus alone when a full screen that is not its own is left', () => {
    renderWithTheme(<DeadPixelTest />)
    act(() => document.dispatchEvent(new Event('fullscreenchange')))
    expect(start()).not.toHaveFocus()
  })

  it('stays in the test while the screen is still full', () => {
    Element.prototype.requestFullscreen = function request() {
      document.fullscreenElement = this
      return Promise.resolve()
    }
    renderWithTheme(<DeadPixelTest />)
    fireEvent.click(start())
    act(() => document.dispatchEvent(new Event('fullscreenchange')))
    expect(box()).toHaveAttribute('data-screen', 'Black')
  })

  it('uses the names older Safari has for the full screen', () => {
    const request = vi.fn(function request() {
      document.webkitFullscreenElement = this
    })
    Element.prototype.webkitRequestFullscreen = request
    document.webkitExitFullscreen = vi.fn()
    renderWithTheme(<DeadPixelTest />)
    fireEvent.click(start())
    expect(request).toHaveBeenCalledOnce()
    fireEvent.keyDown(box(), { key: 'Escape' })
    expect(document.webkitExitFullscreen).toHaveBeenCalledOnce()
  })

  it('carries on in the window when the browser refuses the full screen', async () => {
    Element.prototype.requestFullscreen = () => Promise.reject(new TypeError('not allowed'))
    renderWithTheme(<DeadPixelTest />)
    fireEvent.click(start())
    await act(async () => {})
    expect(box()).toHaveAttribute('data-screen', 'Black')
  })
})
