import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { CopyFormatted, OutputBox } from './parts.jsx'
import { RichOutput } from './RichOutput.jsx'

const result = {
  runs: [{ text: 'Austen, J. ' }, { text: 'Emma', italic: true }, { text: '. Penguin.' }],
  text: 'Austen, J. Emma. Penguin.',
  html: 'Austen, J. <i>Emma</i>. Penguin.',
}

/** A clipboard that keeps what is written to it, in every format. */
function mockClipboard() {
  const written = []
  class Item {
    constructor(parts) {
      this.parts = parts
    }
  }
  vi.stubGlobal('ClipboardItem', Item)
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { write: vi.fn(async (items) => void written.push(...items)), writeText: vi.fn() },
  })
  const read = async (index, type) => written[index].parts[type].text()
  return { written, read }
}

describe('RichOutput', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('shows the placeholder until there is a result', () => {
    renderWithTheme(<RichOutput label="Citation" placeholder="Fill in the form." />)
    expect(screen.getByRole('region', { name: 'Citation' })).toHaveTextContent('Fill in the form.')
    expect(screen.getByRole('button', { name: 'Copy with formatting' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Copy as plain text' })).toBeDisabled()
  })

  it('shows the result with its italics', () => {
    renderWithTheme(<RichOutput result={result} label="Citation" placeholder="Fill in the form." />)
    const region = screen.getByRole('region', { name: 'Citation' })
    expect(region).toHaveTextContent('Austen, J. Emma. Penguin.')
    expect(region.querySelectorAll('i')).toHaveLength(1)
    expect(within(region).getByText('Emma').tagName).toBe('I')
    expect(screen.queryByText('Fill in the form.')).toBeNull()
  })

  it('copies the formatted and the plain version together', async () => {
    const { written, read } = mockClipboard()
    renderWithTheme(<RichOutput result={result} label="Citation" placeholder="" />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy with formatting' }))
    expect(written).toHaveLength(1)
    expect(await read(0, 'text/html')).toBe('Austen, J. <i>Emma</i>. Penguin.')
    expect(written[0].parts['text/html'].type).toBe('text/html')
    expect(await read(0, 'text/plain')).toBe('Austen, J. Emma. Penguin.')
  })
})

describe('CopyFormatted', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('says that it copied, for a second', async () => {
    mockClipboard()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    renderWithTheme(<CopyFormatted html="<b>x</b>" text="x" label="Copy the table" />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy the table' }))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
    await act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByRole('button', { name: 'Copy the table' })).toBeInTheDocument()
  })

  it('has nothing to copy without a result', () => {
    renderWithTheme(<CopyFormatted html="" text="" />)
    expect(screen.getByRole('button', { name: 'Copy with formatting' })).toBeDisabled()
  })
})

describe('OutputBox', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('names its copy button when a page has several, and can be one line high', () => {
    // Mantine sets the height of a text area only outside its test mode.
    vi.stubEnv('NODE_ENV', 'development')
    renderWithTheme(
      <>
        <OutputBox label="Name" value="mail._domainkey" minRows={1} copyName="name" />
        <OutputBox label="Value" value="v=DKIM1" actions={<button>More</button>} />
      </>,
    )
    expect(screen.getByRole('button', { name: 'Copy name' })).toHaveTextContent('Copy')
    expect(screen.getByRole('button', { name: 'Copy' })).toBeEnabled()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('rows', '1')
    expect(screen.getByRole('textbox', { name: 'Value' })).toHaveAttribute('rows', '4')
    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument()
  })
})
