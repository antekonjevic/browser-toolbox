import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import { SAMPLE_HAR } from './har-fixture.js'
import HarAnalyzer from './View.jsx'

const choose = (file) =>
  fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } })
const shown = (id) => document.querySelector(`[data-output="${id}"]`)

describe('HarAnalyzer', () => {
  it('sums up a HAR file in numbers and tables', async () => {
    renderWithTheme(<HarAnalyzer />)
    expect(shown('requests')).toBeNull()
    choose(new File([JSON.stringify(SAMPLE_HAR)], 'shop.har'))
    expect(await screen.findByText('shop.har')).toBeInTheDocument()
    expect(shown('requests')).toHaveTextContent('7')
    expect(shown('transferred')).toHaveTextContent('741.2 KB')
    expect(shown('failed')).toHaveTextContent('2')
    expect(shown('note')).toHaveTextContent('2 of these requests carry cookies')

    const slowest = screen.getByRole('region', { name: 'Slowest requests' })
    const rows = within(slowest).getAllByRole('row')
    expect(rows).toHaveLength(8)
    expect(rows[1]).toHaveTextContent(
      '2.14 s20050 KBGET https://shop.example.com/api/products?page=1',
    )
    expect(
      within(screen.getByRole('region', { name: 'By domain' })).getAllByRole('row'),
    ).toHaveLength(4)
    expect(screen.getByRole('region', { name: 'Failed requests' })).toBeInTheDocument()
  })

  it('says why a file is not a HAR file, and shows no warning when there is nothing to warn of', async () => {
    renderWithTheme(<HarAnalyzer />)
    choose(new File(['{"name": "package"}'], 'package.json'))
    expect(await screen.findByText(/it has no log\.entries list/)).toBeInTheDocument()
    expect(shown('requests')).toBeNull()

    const plain = { log: { entries: [SAMPLE_HAR.log.entries[1]] } }
    choose(new File([JSON.stringify(plain)], 'one.har'))
    await screen.findByText('one.har')
    expect(shown('note')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Failed requests' })).toBeNull()
    expect(shown('loaded')).toHaveTextContent('—')
  })
})
