import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import EmojiPicker from './View.jsx'

const grid = () => screen.queryByRole('group', { name: 'Emoji' })
const buttons = () => within(grid()).getAllByRole('button')
const shown = (id) => document.querySelector(`[data-output="${id}"]`)
const picked = () => screen.getByRole('textbox', { name: 'Picked' }).value
const search = (text) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value: text } })

describe('EmojiPicker', () => {
  it('lists every emoji, and those of a group or a search', () => {
    renderWithTheme(<EmojiPicker />)
    expect(buttons()).toHaveLength(1923)
    expect(shown('count')).toHaveTextContent('1,923 emoji')
    expect(buttons()[0]).toHaveAccessibleName('grinning face')

    fireEvent.change(screen.getByRole('combobox', { name: 'Group' }), {
      target: { value: 'Activities' },
    })
    expect(shown('count')).toHaveTextContent(/^\d+ of 1,923 emoji/)
    search('heart')
    expect(buttons()).toHaveLength(1)
    expect(buttons()[0]).toHaveAccessibleName('heart suit')
  })

  it('says so when a search finds nothing', () => {
    renderWithTheme(<EmojiPicker />)
    search('zzzz')
    expect(grid()).toBeNull()
    expect(shown('count')).toHaveTextContent('0 of 1,923 emoji')
    expect(shown('count')).not.toHaveTextContent('click')
  })

  it('picks emoji one after the other and tells about the last', () => {
    renderWithTheme(<EmojiPicker />)
    expect(shown('name')).toHaveTextContent('—')
    expect(screen.getByRole('button', { name: 'Remove the last' })).toBeDisabled()
    search('thumbs up')
    fireEvent.click(buttons()[0])
    search('croat')
    fireEvent.click(buttons()[0])
    expect(picked()).toBe('\u{1f44d}\u{1f1ed}\u{1f1f7}')
    expect(shown('name')).toHaveTextContent('flag: Croatia')
    expect(shown('codePoints')).toHaveTextContent('U+1F1ED U+1F1F7')
    expect(shown('html')).toHaveTextContent('&#x1F1ED;&#x1F1F7;')
    expect(shown('js')).toHaveTextContent('\\u{1F1ED}\\u{1F1F7}')
    expect(shown('css')).toHaveTextContent('\\1F1ED\\1F1F7')
    expect(shown('units')).toHaveTextContent('4')
    expect(shown('bytes')).toHaveTextContent('8')

    fireEvent.click(screen.getByRole('button', { name: 'Remove the last' }))
    expect(picked()).toBe('\u{1f44d}')
    fireEvent.click(screen.getByRole('button', { name: 'Empty' }))
    expect(picked()).toBe('')
    expect(screen.getByRole('button', { name: 'Empty' })).toBeDisabled()
  })

  it('gives people and hands the chosen skin tone', () => {
    renderWithTheme(<EmojiPicker />)
    search('thumbs up')
    fireEvent.change(screen.getByRole('combobox', { name: 'Skin tone' }), {
      target: { value: '3' },
    })
    expect(buttons()[0]).toHaveTextContent('\u{1f44d}\u{1f3fd}')
    expect(buttons()[0]).toHaveAccessibleName('thumbs up')
    fireEvent.click(buttons()[0])
    expect(picked()).toBe('\u{1f44d}\u{1f3fd}')
    expect(shown('name')).toHaveTextContent('thumbs up: medium skin tone')
  })

  it('has one stop for Tab in the grid, and moves on with the arrow keys', () => {
    renderWithTheme(<EmojiPicker />)
    search('cat')
    const stops = () => buttons().map((button) => button.tabIndex)
    expect(stops().filter((stop) => stop === 0)).toHaveLength(1)
    expect(buttons()[0].tabIndex).toBe(0)

    buttons()[0].focus()
    expect(fireEvent.keyDown(buttons()[0], { key: 'ArrowRight' })).toBe(false)
    expect(buttons()[1]).toHaveFocus()
    expect(buttons()[1].tabIndex).toBe(0)
    expect(buttons()[0].tabIndex).toBe(-1)
    fireEvent.keyDown(buttons()[1], { key: 'End' })
    expect(buttons().at(-1)).toHaveFocus()
    fireEvent.keyDown(buttons().at(-1), { key: 'Home' })
    expect(buttons()[0]).toHaveFocus()
    // Other keys are left alone.
    expect(fireEvent.keyDown(buttons()[0], { key: 'a' })).toBe(true)

    // The stop moves to the emoji that was picked, and back to the start with a new search.
    fireEvent.click(buttons()[2])
    expect(buttons()[2].tabIndex).toBe(0)
    search('dog')
    expect(buttons()[0].tabIndex).toBe(0)
  })
})
