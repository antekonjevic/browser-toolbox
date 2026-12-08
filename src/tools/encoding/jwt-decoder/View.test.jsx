import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import { bytesToBase64 } from '#lib/binary/base64.js'
import JwtDecoder from './View.jsx'

const paste = (text) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'JWT' }), { target: { value: text } })
const b64url = (text) => bytesToBase64(new TextEncoder().encode(text), { urlSafe: true })

describe('JwtDecoder', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.UTC(2026, 11, 8, 12))
  })
  afterEach(() => vi.useRealTimers())

  it('decodes the example token', async () => {
    renderWithTheme(<JwtDecoder />)
    expect(document.querySelector('[data-output="token"]')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))

    expect(screen.getByText('Not expired: it expires in 9 years.')).toBeInTheDocument()
    expect(screen.getByText(/^Signed with HS256\./)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Header' })).toHaveValue(
      '{\n  "alg": "HS256",\n  "typ": "JWT"\n}',
    )
    expect(screen.getByRole('textbox', { name: 'Payload' }).value).toContain(
      '"name": "Ada Lovelace"',
    )
    const exp = document.querySelector('[data-claim="exp"]')
    expect(within(exp).getByText('Expires (exp)')).toBeInTheDocument()
    expect(exp).toHaveTextContent('2036-01-01 00:00:00 UTC, in 9 years')
    expect(exp).toHaveTextContent(/Your time: Jan 1, 2036, 12:00:00\sAM UTC/)
    expect(screen.getByText('YqlG2WKFXTOBGFUAatLAQq-qILUDf3f9y5rsxcXdDpM')).toBeInTheDocument()
  })

  it('marks expired tokens and shows payloads that are not JSON', () => {
    renderWithTheme(<JwtDecoder />)
    paste(`${b64url('{"alg":"RS256"}')}.${b64url('{"exp":1765152000}')}.c2ln`)
    expect(screen.getByText('Expired last year.')).toBeInTheDocument()

    paste(`${b64url('{"alg":"none"}')}.${b64url('plain text')}.`)
    expect(screen.getByText('This token is not signed.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Payload (not JSON)' })).toHaveValue('plain text')
    expect(screen.queryByRole('heading', { name: 'Times' })).toBeNull()
    expect(screen.queryByText('Signature (base64url)')).toBeNull()

    paste(`${b64url('{}')}.${b64url('{}')}.c2ln`)
    expect(screen.getByText(/^Signed with an unnamed algorithm\./)).toBeInTheDocument()
  })

  it('explains what is wrong with a token', () => {
    renderWithTheme(<JwtDecoder />)
    paste('abc')
    expect(
      screen.getByText('A JWT has three parts separated by dots; this has 1.'),
    ).toBeInTheDocument()
    paste('')
    expect(screen.queryByText(/three parts/)).toBeNull()
  })
})
