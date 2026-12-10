import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import TierListMaker from './View.jsx'

const row = (name) => screen.getByRole('group', { name })
const items = (name) =>
  within(row(name))
    .queryAllByRole('listitem')
    .map((item) => item.textContent)
const item = (name) => screen.getByRole('button', { name, pressed: undefined })
const place = (where) =>
  screen.getByRole('button', { name: `${where}: move the selected item here` })
const press = (name) => userEvent.click(screen.getByRole('button', { name }))
const count = () => document.querySelector('[data-output="count"]').textContent
const said = () => document.querySelector('[data-output="announcement"]').textContent

async function example() {
  renderWithTheme(<TierListMaker />)
  await press('Try this example')
}

describe('TierListMaker', () => {
  it('adds items to the ones that wait', async () => {
    renderWithTheme(<TierListMaker />)
    expect(count()).toBe('Nothing to rank yet.')
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Copy tier list' })).toBeDisabled()
    const box = screen.getByRole('textbox', { name: 'New items' })
    await userEvent.type(box, 'Tea, Coffee')
    await press('Add')
    expect(box).toHaveValue('')
    await userEvent.type(box, 'Water{Enter}')
    expect(items('Not ranked')).toEqual(['Tea', 'Coffee', 'Water'])
    expect(count()).toBe('3 items, 0 ranked.')
    await userEvent.type(box, 'Tea{Enter}')
    expect(count()).toBe('3 items, 0 ranked.')
  })

  it('moves the selected item to the tier whose letter is pressed', async () => {
    await example()
    expect(items('Not ranked')).toHaveLength(6)
    expect(place('S')).toBeDisabled()

    await userEvent.click(item('Cherries'))
    expect(item('Cherries')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(place('S'))
    expect(items('Tier S')).toEqual(['Cherries'])
    expect(said()).toBe('Cherries is now in tier S.')
    expect(item('Cherries')).toHaveAttribute('aria-pressed', 'false')
    expect(place('S')).toBeDisabled()

    await userEvent.click(item('Pears'))
    await userEvent.click(place('F'))
    await userEvent.click(item('Apples'))
    await userEvent.click(place('S'))
    expect(items('Tier S')).toEqual(['Cherries', 'Apples'])
    expect(items('Tier F')).toEqual(['Pears'])
    expect(count()).toBe('6 items, 3 ranked.')
    expect(screen.getByRole('button', { name: 'Copy tier list' })).toBeEnabled()

    // Back among the unranked, and selecting twice lets go.
    await userEvent.click(item('Apples'))
    await userEvent.click(place('Not ranked'))
    expect(items('Not ranked').at(-1)).toBe('Apples')
    await userEvent.click(item('Grapes'))
    await userEvent.click(item('Grapes'))
    expect(place('A')).toBeDisabled()
  })

  it('takes an item that is dragged into a row', async () => {
    await example()
    const tier = row('Tier B')
    fireEvent.dragStart(item('Bananas'))
    fireEvent.dragOver(tier)
    expect(tier.className).toContain('over')
    fireEvent.dragLeave(tier)
    expect(tier.className).not.toContain('over')
    fireEvent.dragOver(tier)
    fireEvent.drop(tier)
    expect(items('Tier B')).toEqual(['Bananas'])
    expect(tier.className).not.toContain('over')
    // A drop of something that is not an item changes nothing.
    fireEvent.drop(row('Tier A'))
    expect(items('Tier A')).toEqual([])
  })

  it('deletes the selected item, and starts over', async () => {
    await example()
    expect(screen.getByRole('button', { name: 'Delete the selected item' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Start over' })).toBeDisabled()
    await userEvent.click(item('Oranges'))
    await press('Delete the selected item')
    expect(screen.queryByRole('button', { name: 'Oranges' })).toBeNull()
    expect(said()).toBe('Oranges is deleted.')
    expect(count()).toBe('5 items, 0 ranked.')

    await userEvent.click(item('Grapes'))
    await userEvent.click(place('A'))
    await userEvent.click(item('Pears'))
    await press('Start over')
    expect(items('Tier A')).toEqual([])
    expect(items('Not ranked')).toEqual(['Grapes', 'Apples', 'Bananas', 'Cherries', 'Pears'])
    expect(item('Pears')).toHaveAttribute('aria-pressed', 'false')
    expect(said()).toBe('Every item is unranked again.')
  })
})
