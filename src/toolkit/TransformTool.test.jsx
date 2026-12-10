import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import * as base64Decode from '../tools/encoding/base64-decode/tool.js'
import * as hexToRgb from '../tools/color/hex-to-rgb/tool.js'
import * as calculator from '../tools/calculators/math-expression-calculator/tool.js'
import * as base64Encode from '../tools/encoding/base64-encode/tool.js'
import * as shuffler from '../tools/generators/list-shuffler/tool.js'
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

  it('says under the label what can be typed, for a tool that has a hint', () => {
    const { unmount } = renderWithTheme(<TransformTool tool={calculator} />)
    expect(box('Calculations')).toHaveAccessibleDescription(/200 \+ 10% is 220/)
    unmount()
    renderWithTheme(<TransformTool tool={base64Encode} />)
    expect(box('Text')).toHaveAccessibleDescription('')
  })

  it('shows the colors of the output of a tool that has them', async () => {
    renderWithTheme(<TransformTool tool={hexToRgb} />)
    expect(screen.queryByRole('group', { name: 'Colors' })).toBeNull()
    await userEvent.type(box('HEX colors'), '#f80{Enter}#1c7ed680')
    await screen.findByDisplayValue(/rgba\(28, 126, 214, 0.5\)/)
    const shown = screen.getAllByRole('img').map((swatch) => swatch.getAttribute('aria-label'))
    expect(shown).toEqual(['#ff8800', '#1c7ed680'])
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
    expect(run.mock.calls.map(([, options]) => options.size)).not.toContain(1.5)
  })

  it('shows the first example, and loads it on request', async () => {
    renderWithTheme(<TransformTool tool={base64Encode} />)
    expect(screen.getByRole('heading', { name: 'Example' })).toBeInTheDocument()
    expect(screen.getByText('SGVsbG8sIHdvcmxkIQ==')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    expect(box('Text')).toHaveValue('Hello, world!')
    expect(await screen.findByDisplayValue('SGVsbG8sIHdvcmxkIQ==')).toBe(box('Base64'))
  })

  describe('a tool that reads the time', () => {
    const tool = {
      run: (input, options, random, now) => `${input} in ${now.getUTCFullYear()}: ${random}`,
      examples: [{ input: 'then', now: '2001-02-03T04:05:06Z', output: 'then in 2001: undefined' }],
    }

    it('gets the current time, and no random source', async () => {
      renderWithTheme(<TransformTool tool={tool} />)
      await userEvent.type(box('Input'), 'a')
      const year = new Date().getUTCFullYear()
      expect(await screen.findByDisplayValue(`a in ${year}: undefined`)).toBe(box('Output'))
    })

    it('shows the example at the time it was written for, until it is edited', async () => {
      renderWithTheme(<TransformTool tool={tool} />)
      await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
      expect(await screen.findByDisplayValue('then in 2001: undefined')).toBe(box('Output'))
      await userEvent.type(box('Input'), '!')
      const year = new Date().getUTCFullYear()
      expect(await screen.findByDisplayValue(`then! in ${year}: undefined`)).toBe(box('Output'))
    })

    it('gives a tool with randomness the time as well', async () => {
      const random = {
        ...tool,
        again: 'Again',
        run: (input, options, random, now) => `${random.int(1)} ${now.getUTCFullYear()}`,
      }
      renderWithTheme(<TransformTool tool={random} />)
      await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
      expect(await screen.findByDisplayValue('0 2001')).toBe(box('Output'))
    })
  })

  describe('a tool that uses randomness', () => {
    const items = Array.from({ length: 30 }, (_, index) => `item ${index + 1}`).join('\n')

    it('gets a random source, and runs again on request', async () => {
      const seen = []
      const tool = {
        again: 'Roll again',
        run: (input, options, random) => {
          seen.push(random)
          return `${input}: ${random.int(1000000)}`
        },
      }
      renderWithTheme(<TransformTool tool={tool} />)
      const button = screen.getByRole('button', { name: 'Roll again' })
      expect(button).toBeDisabled()
      await userEvent.type(box('Input'), 'd')
      await vi.waitFor(() => expect(box('Output').value).toMatch(/^d: \d+$/))
      const first = box('Output').value
      await userEvent.click(button)
      await vi.waitFor(() => expect(box('Output')).not.toHaveValue(first))
      expect(seen.at(-1).bytes(4)).toHaveLength(4)
    })

    it('shows the example as it is written, then draws anew when it is edited', async () => {
      renderWithTheme(<TransformTool tool={shuffler} />)
      const [example] = shuffler.examples
      await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
      await vi.waitFor(() => expect(box('Shuffled list')).toHaveValue(example.output))

      // Thirty items in the same order twice would be chance of one in 30 factorial.
      await userEvent.clear(box('List (one item per line)'))
      await userEvent.click(box('List (one item per line)'))
      await userEvent.paste(items)
      await vi.waitFor(() => expect(box('Shuffled list').value.split('\n')).toHaveLength(30))
      const first = box('Shuffled list').value
      expect(first.split('\n').sort()).toEqual(items.split('\n').sort())
      await userEvent.click(screen.getByRole('button', { name: 'Shuffle again' }))
      await vi.waitFor(() => expect(box('Shuffled list')).not.toHaveValue(first))
    })

    it('has no button for a tool without randomness', () => {
      renderWithTheme(<TransformTool tool={base64Encode} />)
      expect(screen.queryByRole('button', { name: /again/ })).toBeNull()
    })
  })
})
