import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import MarkdownTableGenerator from './View.jsx'

const cell = (name) => screen.getByLabelText(name)
const type = (name, value) => fireEvent.change(cell(name), { target: { value } })
const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const table = () => screen.getByLabelText('Markdown table').value
const inputs = () => document.querySelectorAll('[data-output="grid"] tbody input').length

describe('MarkdownTableGenerator', () => {
  it('starts with nine empty cells and no table', () => {
    renderWithTheme(<MarkdownTableGenerator />)
    expect(inputs()).toBe(9)
    expect(table()).toBe('')
    expect(cell('Header of column 1')).toHaveValue('')
    expect(cell('Row 2, column 3')).toHaveValue('')
  })

  it('writes the table as the cells are typed, with the alignment of each column', () => {
    renderWithTheme(<MarkdownTableGenerator />)
    type('Header of column 1', 'Name')
    type('Header of column 2', 'Age')
    type('Row 1, column 1', 'Ada')
    type('Row 1, column 2', '36')
    press('Remove the last column')
    press('Remove the last row')
    fireEvent.change(cell('Alignment of column 2'), { target: { value: 'right' } })
    expect(table()).toBe('| Name | Age |\n| ---- | --: |\n| Ada  |  36 |')
    fireEvent.click(screen.getByLabelText('Line up the columns'))
    expect(table()).toBe('| Name | Age |\n| --- | --: |\n| Ada | 36 |')
  })

  it('grows and shrinks, and stops at one row and one column', () => {
    renderWithTheme(<MarkdownTableGenerator />)
    press('Add a row')
    press('Add a column')
    expect(inputs()).toBe(16)
    for (let i = 0; i < 3; i++) press('Remove the last row')
    for (let i = 0; i < 3; i++) press('Remove the last column')
    expect(inputs()).toBe(1)
    expect(screen.getByRole('button', { name: 'Remove the last row' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Remove the last column' })).toBeDisabled()
  })

  it('takes cells pasted from a spreadsheet, and a pasted word as a word', () => {
    renderWithTheme(<MarkdownTableGenerator />)
    const paste = (name, text) =>
      fireEvent.paste(cell(name), { clipboardData: { getData: () => text } })
    paste('Row 1, column 2', 'a\tb\tc\n1\t2\t3\n4\t5\t6')
    expect(inputs()).toBe(16)
    expect(cell('Row 1, column 2')).toHaveValue('a')
    expect(cell('Row 3, column 4')).toHaveValue('6')
    paste('Header of column 1', 'plain')
    // A single word is left to the browser, which types it into the cell.
    expect(cell('Header of column 1')).toHaveValue('')
  })

  it('loads the example and empties the cells again', () => {
    renderWithTheme(<MarkdownTableGenerator />)
    fireEvent.click(screen.getByLabelText('Line up the columns'))
    press('Try this example')
    expect(cell('Header of column 3')).toHaveValue('Works offline')
    expect(cell('Alignment of column 3')).toHaveValue('center')
    expect(table()).toContain('| :----------- | :--- | :-----------: |')
    press('Empty the cells')
    expect(inputs()).toBe(9)
    expect(table()).toBe('')
    expect(cell('Alignment of column 3')).toHaveValue('none')
  })
})
