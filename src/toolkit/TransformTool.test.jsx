import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import * as base64Decode from '../tools/encoding/base64-decode/tool.js'
import * as base64Encode from '../tools/encoding/base64-encode/tool.js'
import * as sha256 from '../tools/generators/sha256-hash-generator/tool.js'
import TransformTool from './TransformTool.jsx'

const box = (name) => screen.getByRole('textbox', { name })

describe('TransformTool', () => {
  it('shows the output as the user types', async () => {
    renderWithTheme(<TransformTool tool={base64Encode} />)
    expect(box('Base64')).toHaveValue('')
    await userEvent.type(box('Text'), 'hello')
    expect(await screen.findByDisplayValue('aGVsbG8=')).toBe(box('Base64'))
  })

  it('reruns when an option changes', async () => {
    renderWithTheme(<TransformTool tool={base64Encode} />)
    await userEvent.type(box('Text'), '<<???>>')
    await screen.findByDisplayValue('PDw/Pz8+Pg==')
    await userEvent.click(screen.getByRole('switch', { name: /URL-safe/ }))
    expect(await screen.findByDisplayValue('PDw_Pz8-Pg')).toBe(box('Base64'))
  })

  it('shows a ToolError message and clears the output', async () => {
    renderWithTheme(<TransformTool tool={base64Decode} />)
    await userEvent.type(box('Base64'), 'Zm9v')
    await screen.findByDisplayValue('foo')
    await userEvent.type(box('Base64'), '!')
    expect(await screen.findByText(/This is not valid Base64/)).toBeInTheDocument()
    expect(box('Text')).toHaveValue('')
  })

  it('reports unexpected errors as bugs', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const tool = {
      run: () => {
        throw new TypeError('oops')
      },
      examples: [],
    }
    renderWithTheme(<TransformTool tool={tool} />)
    await userEvent.type(box('Input'), 'x')
    expect(await screen.findByText(/Something went wrong in this tool/)).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalledWith(expect.any(TypeError))
    consoleError.mockRestore()
  })

  it('does not run on empty input, unless the tool asks to', async () => {
    const run = vi.fn(() => 'ran')
    renderWithTheme(<TransformTool tool={{ run }} />)
    await act(() => Promise.resolve())
    expect(run).not.toHaveBeenCalled()

    renderWithTheme(<TransformTool tool={sha256} />)
    expect(
      await screen.findByDisplayValue(
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      ),
    ).toBeInTheDocument()
  })

  it('keeps only the latest result when an earlier run finishes last', async () => {
    const pending = []
    const tool = {
      run: (input) => new Promise((resolve) => pending.push(() => resolve(input.toUpperCase()))),
    }
    renderWithTheme(<TransformTool tool={tool} />)
    await userEvent.type(box('Input'), 'ab')
    await vi.waitFor(() => expect(pending).toHaveLength(2))
    await act(async () => pending[1]())
    await act(async () => pending[0]())
    expect(box('Output')).toHaveValue('AB')
  })

  it('waits for valid options, and shows what is wrong', async () => {
    const run = vi.fn((input, { size }) => input.repeat(size))
    const tool = {
      run,
      options: [{ id: 'size', type: 'number', label: 'Size', default: 2, min: 1, integer: true }],
    }
    renderWithTheme(<TransformTool tool={tool} />)
    await userEvent.type(box('Input'), 'a')
    await screen.findByDisplayValue('aa')
    await userEvent.clear(box('Size'))
    await userEvent.type(box('Size'), '1.5')
    expect(await screen.findByText('Enter a whole number.')).toBeInTheDocument()
    expect(box('Output')).toHaveValue('')
    expect(run).not.toHaveBeenCalledWith('a', { size: 1.5 })
  })

  it('shows the first example, and loads it on request', async () => {
    renderWithTheme(<TransformTool tool={base64Encode} />)
    expect(screen.getByRole('heading', { name: 'Example' })).toBeInTheDocument()
    expect(screen.getByText('SGVsbG8sIHdvcmxkIQ==')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    expect(box('Text')).toHaveValue('Hello, world!')
    expect(await screen.findByDisplayValue('SGVsbG8sIHdvcmxkIQ==')).toBe(box('Base64'))
  })
})
