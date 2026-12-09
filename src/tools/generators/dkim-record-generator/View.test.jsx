import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import DkimRecordGenerator from './View.jsx'

const box = (name) => screen.getByRole('textbox', { name })
const generateButton = () => screen.getByRole('button', { name: /Generate (a new )?key pair/ })

/** Fills in the domain, chooses the small key (fast to make) and generates. */
async function generate(domain = 'example.com') {
  await userEvent.type(box(/^Domain/), domain)
  await userEvent.click(screen.getByText('1024 bits'))
  await userEvent.click(generateButton())
  await screen.findByRole('textbox', { name: 'Name of the TXT record' })
}

describe('DkimRecordGenerator', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete URL.createObjectURL
    delete URL.revokeObjectURL
  })

  it('waits for a domain, then makes the keys and the record', async () => {
    renderWithTheme(<DkimRecordGenerator />)
    expect(generateButton()).toBeDisabled()
    await generate()
    expect(box('Name of the TXT record')).toHaveValue('mail._domainkey.example.com')
    expect(box('Value of the TXT record').value).toMatch(
      /^v=DKIM1; k=rsa; p=MIGfMA0[A-Za-z0-9+/]+$/,
    )
    expect(box(/Value in quoted parts/).value).toBe(`"${box('Value of the TXT record').value}"`)
    expect(box(/Private key/).value).toMatch(/^-----BEGIN PRIVATE KEY-----\n/)
    expect(screen.getByRole('button', { name: 'Copy private key' })).toBeEnabled()
  })

  it('keeps the keys while the name is edited, and makes new ones on request', async () => {
    renderWithTheme(<DkimRecordGenerator />)
    await generate()
    const value = box('Value of the TXT record').value
    await userEvent.clear(box(/^Selector/))
    expect(screen.queryByRole('textbox', { name: 'Name of the TXT record' })).toBeNull()
    await userEvent.type(box(/^Selector/), 's2026')
    expect(box('Name of the TXT record')).toHaveValue('s2026._domainkey.example.com')
    expect(box('Value of the TXT record')).toHaveValue(value)

    await userEvent.click(generateButton())
    await vi.waitFor(() => expect(box('Value of the TXT record')).not.toHaveValue(value))

    // A key of another size has to be made first.
    await userEvent.click(screen.getByText('2048 bits'))
    expect(screen.queryByRole('textbox', { name: 'Name of the TXT record' })).toBeNull()
    expect(generateButton()).toHaveTextContent('Generate key pair')
  })

  it('explains a wrong domain', async () => {
    renderWithTheme(<DkimRecordGenerator />)
    await generate()
    await userEvent.type(box(/^Domain/), '/mail')
    expect(await screen.findByText(/The domain does not look right/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Name of the TXT record' })).toBeNull()
  })

  it('saves the private key as a file', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:mock')
    URL.revokeObjectURL = vi.fn()
    let name
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      name = this.download
    })
    renderWithTheme(<DkimRecordGenerator />)
    await generate()
    await userEvent.click(screen.getByRole('button', { name: 'Download private key' }))
    expect(name).toBe('mail._domainkey.example.com.private.pem')
    expect(await URL.createObjectURL.mock.calls[0][0].text()).toBe(box(/Private key/).value)
  })
})
