import { createHash } from 'node:crypto'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import { STREAM_HASHES } from '#lib/crypto/stream-hash.js'
import FileHashGenerator from './View.jsx'

const TEXT = 'The quick brown fox jumps over the lazy dog'
const node = (name, text = TEXT) => createHash(name).update(text).digest('hex')
const choose = (file) =>
  fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } })
const shown = (id) => document.querySelector(`[data-output="${id}"]`)
const hash = (name) => screen.getByRole('textbox', { name })
const chip = (name) => screen.getByRole('checkbox', { name })
const expectedBox = () => screen.getByRole('textbox', { name: /^Expected hash/ })

/** A file whose pieces arrive only when the test lets them. */
function slowFile(pieces) {
  const waiting = []
  const file = {
    name: 'slow.bin',
    size: pieces * 2 * 1024 * 1024,
    slice: () => ({
      arrayBuffer: () => new Promise((resolve) => waiting.push(() => resolve(new ArrayBuffer(8)))),
    }),
  }
  const next = async () => {
    await vi.waitFor(() => expect(waiting.length).toBeGreaterThan(0))
    waiting.shift()()
  }
  return { file, next }
}

describe('FileHashGenerator', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows the usual hashes of a file', async () => {
    renderWithTheme(<FileHashGenerator />)
    expect(shown('name')).toBeNull()
    choose(new File([TEXT], 'fox.txt'))
    expect(await screen.findByDisplayValue(node('sha256'))).toBe(hash('SHA-256'))
    expect(shown('name')).toHaveTextContent('fox.txt (43 bytes)')
    expect(hash('MD5')).toHaveValue('9e107d9d372bb6826bd81d3542a419d6')
    expect(hash('SHA-1')).toHaveValue('2fd4e1c67a2d28fced849ee1bb76e7391b93eb12')
    expect(screen.queryByRole('textbox', { name: 'SHA-512' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Copy the SHA-256 hash' })).toBeEnabled()
    expect(shown('progress')).toBeNull()
  })

  it('follows the choice of hashes, for the file that is there', async () => {
    renderWithTheme(<FileHashGenerator />)
    // Without a file a choice starts nothing.
    await userEvent.click(chip('CRC-32'))
    expect(shown('name')).toBeNull()
    choose(new File([TEXT], 'fox.txt'))
    expect(await screen.findByDisplayValue('414fa339')).toBe(hash('CRC-32'))

    await userEvent.click(chip('SHA-512'))
    expect(await screen.findByDisplayValue(node('sha512'))).toBe(hash('SHA-512'))
    await userEvent.click(chip('MD5'))
    await vi.waitFor(() => expect(screen.queryByRole('textbox', { name: 'MD5' })).toBeNull())
    expect(hash('SHA-1')).toBeInTheDocument()

    for (const name of ['SHA-1', 'SHA-256', 'SHA-512', 'CRC-32']) await userEvent.click(chip(name))
    expect(await screen.findByText('Choose at least one hash.')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'SHA-1' })).toBeNull()
  })

  it('compares with the hash that is expected', async () => {
    renderWithTheme(<FileHashGenerator />)
    fireEvent.change(expectedBox(), { target: { value: node('sha256').toUpperCase() } })
    // Nothing to compare with yet.
    expect(shown('verdict')).toBeNull()
    choose(new File([TEXT], 'fox.txt'))
    await screen.findByDisplayValue(node('sha256'))
    expect(shown('verdict')).toHaveTextContent('Match: this is the SHA-256 hash of the file.')
    expect(shown('verdict')).toHaveAttribute('data-match', 'true')

    fireEvent.change(expectedBox(), { target: { value: node('sha256', 'another file') } })
    expect(shown('verdict')).toHaveTextContent(
      'No match: the SHA-256 hash of the file is a different one.',
    )
    expect(shown('verdict')).toHaveAttribute('data-match', 'false')
    fireEvent.change(expectedBox(), { target: { value: '' } })
    expect(shown('verdict')).toBeNull()
  })

  it('says how far it is with a large file, and can be stopped', async () => {
    const { file, next } = slowFile(4)
    renderWithTheme(<FileHashGenerator />)
    choose(file)
    expect(await screen.findByText('Reading the file: 0%')).toBeInTheDocument()
    expect(shown('name')).toHaveTextContent('slow.bin (8 MB)')
    await next()
    expect(await screen.findByText('Reading the file: 25%')).toBeInTheDocument()
    expect(
      screen.getByRole('progressbar', { name: 'How much of the file is read' }),
    ).toHaveAttribute('aria-valuenow', '25')

    await userEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(shown('progress')).toBeNull()
    expect(shown('stopped')).toHaveTextContent('Stopped.')
    // The piece that was on its way changes nothing any more.
    await next()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(shown('progress')).toBeNull()
    expect(screen.queryByRole('textbox', { name: 'SHA-256' })).toBeNull()
  })

  it('drops a file that is still being read when another one comes', async () => {
    const { file, next } = slowFile(2)
    renderWithTheme(<FileHashGenerator />)
    choose(file)
    await screen.findByText('Reading the file: 0%')
    choose(new File([TEXT], 'fox.txt'))
    expect(await screen.findByDisplayValue(node('sha256'))).toBe(hash('SHA-256'))
    await next()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(shown('name')).toHaveTextContent('fox.txt (43 bytes)')
    expect(hash('SHA-256')).toHaveValue(node('sha256'))
  })

  it('says so when a file cannot be read, and reports a bug as a bug', async () => {
    const gone = {
      name: 'gone.bin',
      size: 5,
      slice: () => ({ arrayBuffer: () => Promise.reject(new Error('gone')) }),
    }
    renderWithTheme(<FileHashGenerator />)
    choose(gone)
    expect(await screen.findByText(/The file could not be read/)).toBeInTheDocument()
    expect(shown('progress')).toBeNull()

    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(STREAM_HASHES[0], 'start').mockImplementation(() => {
      throw new TypeError('a bug')
    })
    choose(new File([TEXT], 'fox.txt'))
    expect(await screen.findByText(/Something went wrong in this tool/)).toBeInTheDocument()
    expect(consoleError).toHaveBeenCalledWith(expect.any(TypeError))
  })

  it('keeps quiet about a file that fails after another one was chosen', async () => {
    let fail
    const failing = {
      name: 'late.bin',
      size: 5,
      slice: () => ({ arrayBuffer: () => new Promise((_, reject) => (fail = reject)) }),
    }
    renderWithTheme(<FileHashGenerator />)
    choose(failing)
    await vi.waitFor(() => expect(fail).toBeTypeOf('function'))
    choose(new File([TEXT], 'fox.txt'))
    await screen.findByDisplayValue(node('sha256'))
    fail(new Error('too late'))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.queryByText(/could not be read/)).toBeNull()
    expect(shown('name')).toHaveTextContent('fox.txt (43 bytes)')
  })
})
