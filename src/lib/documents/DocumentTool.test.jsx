import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../tests/render.jsx'
import * as invoice from '../../tools/generators/invoice-generator/tool.js'
import { DocumentTool } from './DocumentTool.jsx'

const box = (name) => screen.getByRole('textbox', { name })
const sheet = async (name = 'Invoice') => within(await screen.findByRole('region', { name }))
const cells = (row) =>
  within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent)

/** Fills in the two names the form waits for. */
async function start() {
  renderWithTheme(<DocumentTool tool={invoice} />)
  await userEvent.type(box(/^From/), 'Us')
  await userEvent.type(box(/^Bill to/), 'Them')
}

describe('DocumentTool', () => {
  it('waits for the two parties, then shows a document that follows the form', async () => {
    renderWithTheme(<DocumentTool tool={invoice} />)
    expect(screen.queryByRole('region', { name: /Invoice/ })).toBeNull()
    await userEvent.type(box(/^From/), 'Us{Enter}Main Street 1')
    expect(screen.queryByRole('region', { name: /Invoice/ })).toBeNull()
    await userEvent.type(box(/^Bill to/), 'Them')
    const document = await sheet()
    expect(document.getByText(/Main Street 1/)).toHaveTextContent('Us Main Street 1')
    expect(document.getByRole('row', { name: 'Amount due $0.00' })).toBeInTheDocument()

    await userEvent.type(box('Invoice number'), 'INV-9')
    expect((await sheet('Invoice INV-9')).getByText('INV-9')).toBeInTheDocument()
  })

  it('adds up the lines as they are typed', async () => {
    await start()
    await userEvent.type(box('Description, line 1'), 'Design')
    await userEvent.type(box('Unit price, line 1'), '40')
    await userEvent.clear(box('Quantity, line 1'))
    await userEvent.type(box('Quantity, line 1'), '2.5')
    const document = await sheet()
    expect(
      await document.findByRole('row', { name: 'Design 2.5 $40.00 $100.00' }),
    ).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Add a line' }))
    await userEvent.type(box('Description, line 2'), 'Print')
    await userEvent.type(box('Unit price, line 2'), '9.99')
    expect(await document.findByRole('row', { name: 'Amount due $109.99' })).toBeInTheDocument()
    expect(box('Quantity, line 2')).toHaveValue('1')

    // While the tax field is empty the form waits, and the document is drawn anew after it.
    await userEvent.type(box('Tax in %'), '{Backspace}10')
    const taxed = await sheet()
    expect(await taxed.findByRole('row', { name: 'Tax (10%) $11.00' })).toBeInTheDocument()
    await userEvent.clear(box('Name of the tax'))
    await userEvent.type(box('Name of the tax'), 'GST')
    expect(await taxed.findByRole('row', { name: 'GST (10%) $11.00' })).toBeInTheDocument()
    expect(taxed.getByRole('row', { name: 'Amount due $120.99' })).toBeInTheDocument()
  })

  it('removes a line, but never the last one', async () => {
    await start()
    expect(screen.getByRole('button', { name: 'Remove line 1' })).toBeDisabled()
    await userEvent.type(box('Description, line 1'), 'First')
    await userEvent.click(screen.getByRole('button', { name: 'Add a line' }))
    await userEvent.type(box('Description, line 2'), 'Second')
    await userEvent.click(screen.getByRole('button', { name: 'Remove line 1' }))
    expect(box('Description, line 1')).toHaveValue('Second')
    expect(screen.queryByRole('textbox', { name: 'Description, line 2' })).toBeNull()
    const rows = (await sheet()).getAllByRole('row')
    expect(cells(rows[1])).toEqual(['Second', '1', '$0.00', '$0.00'])
  })

  it('says which line it cannot read, and takes the document away meanwhile', async () => {
    await start()
    await userEvent.type(box('Description, line 1'), 'Design')
    await userEvent.type(box('Unit price, line 1'), 'forty')
    expect(await screen.findByText('Line 1: the price is not a number.')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /Invoice/ })).toBeNull()
  })

  it('describes its example in a sentence', () => {
    renderWithTheme(<DocumentTool tool={invoice} />)
    expect(screen.getByText('An invoice for two services, with 20% VAT.')).toBeInTheDocument()
  })
})
