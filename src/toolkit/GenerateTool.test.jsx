import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import * as sequence from '../tools/generators/arithmetic-sequence-generator/tool.js'
import * as password from '../tools/generators/password-generator/tool.js'
import * as uuid from '../tools/generators/uuid-generator/tool.js'
import GenerateTool from './GenerateTool.jsx'
import { ToolError } from './tool-error.js'

const output = (name) => screen.getByRole('textbox', { name })

describe('GenerateTool', () => {
  it('generates on load, with real randomness and the current time', async () => {
    const generate = vi.fn(() => 'value')
    renderWithTheme(<GenerateTool tool={{ generate }} />)
    expect(await screen.findByDisplayValue('value')).toBe(output('Output'))
    const [options, random, now] = generate.mock.calls[0]
    expect(options).toEqual({})
    expect(random.int(10)).toBeLessThan(10)
    expect(now).toBeInstanceOf(Date)
  })

  it('generates again on request and when an option changes', async () => {
    renderWithTheme(<GenerateTool tool={uuid} />)
    await vi.waitFor(() => expect(output('UUIDs').value.split('\n')).toHaveLength(5))
    const first = output('UUIDs').value
    await userEvent.click(screen.getByRole('button', { name: 'Generate again' }))
    await vi.waitFor(() => expect(output('UUIDs')).not.toHaveValue(first))

    await userEvent.click(screen.getByText('v7 (time-ordered)'))
    await vi.waitFor(() => expect(output('UUIDs').value).toMatch(/^[0-9a-f-]{14}7/))
    const count = screen.getByRole('textbox', { name: 'How many' })
    await userEvent.clear(count)
    await userEvent.type(count, '2')
    await vi.waitFor(() => expect(output('UUIDs').value.split('\n')).toHaveLength(2))
  })

  it('shows field errors and disables generating', async () => {
    renderWithTheme(<GenerateTool tool={uuid} />)
    const count = screen.getByRole('textbox', { name: 'How many' })
    await userEvent.clear(count)
    await userEvent.type(count, '5000')
    expect(await screen.findByText('Enter a number from 1 to 1000.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Generate again' })).toBeDisabled()
    expect(output('UUIDs')).toHaveValue('')
  })

  it('shows a ToolError message', async () => {
    renderWithTheme(<GenerateTool tool={password} />)
    await vi.waitFor(() => expect(output('Password').value).toHaveLength(20))
    for (const name of [/Lowercase/, /Uppercase/, /Digits/, /Symbols/]) {
      await userEvent.click(screen.getByRole('switch', { name }))
    }
    expect(await screen.findByText('Choose at least one kind of character.')).toBeInTheDocument()
    expect(output('Password')).toHaveValue('')
  })

  it('shows a result of several parts in a box each', async () => {
    let round = 0
    const tool = {
      generate: () => `private ${++round}\nsecond line\n\npublic ${round}`,
      outputLabels: ['Private key', 'Public key'],
    }
    renderWithTheme(<GenerateTool tool={tool} />)
    await vi.waitFor(() => expect(output('Private key')).toHaveValue('private 1\nsecond line'))
    expect(output('Public key')).toHaveValue('public 1')
    expect(screen.getAllByRole('button', { name: /^Copy/ })).toHaveLength(2)
    // One button makes both anew.
    expect(screen.getAllByRole('button', { name: 'Generate again' })).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Generate again' }))
    await vi.waitFor(() => expect(output('Public key')).toHaveValue('public 2'))
    expect(output('Private key')).toHaveValue('private 2\nsecond line')
  })

  it('leaves the boxes empty while a result of several parts is not there', async () => {
    const tool = {
      generate: () => {
        throw new ToolError('No key today.')
      },
      outputLabels: ['Private key', 'Public key'],
    }
    renderWithTheme(<GenerateTool tool={tool} />)
    expect(await screen.findByText('No key today.')).toBeInTheDocument()
    expect(output('Private key')).toHaveValue('')
    expect(output('Public key')).toHaveValue('')
  })

  it('has no button to generate again when the result depends on the options alone', async () => {
    renderWithTheme(<GenerateTool tool={sequence} />)
    const label = sequence.outputLabel ?? 'Output'
    await vi.waitFor(() => expect(output(label).value).not.toBe(''))
    expect(screen.queryByRole('button', { name: 'Generate again' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Copy' })).toBeEnabled()
  })
})
