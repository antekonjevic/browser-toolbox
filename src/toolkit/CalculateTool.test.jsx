import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import * as aspectRatio from '../tools/calculators/aspect-ratio-calculator/tool.js'
import * as lengthConverter from '../tools/calculators/length-converter/tool.js'
import * as percentChange from '../tools/calculators/percent-change-calculator/tool.js'
import * as salesTax from '../tools/calculators/sales-tax-calculator/tool.js'
import * as cacheHitRatio from '../tools/cloud/cache-hit-ratio-calculator/tool.js'
import * as pxToRem from '../tools/color/px-to-rem/tool.js'
import CalculateTool from './CalculateTool.jsx'

const result = (id) => document.querySelector(`[data-output="${id}"]`)
const field = (name) => screen.getByRole('textbox', { name })

async function retype(name, text) {
  await userEvent.clear(field(name))
  if (text) await userEvent.type(field(name), text)
}

describe('CalculateTool', () => {
  it('shows the results for the default values once loaded', async () => {
    renderWithTheme(<CalculateTool tool={percentChange} />)
    expect(result('change')).toHaveTextContent('—')
    await vi.waitFor(() => expect(result('change')).toHaveTextContent('25%'))
    expect(result('difference')).toHaveTextContent('20')
    expect(screen.getByRole('button', { name: 'Copy Change' })).toBeInTheDocument()
  })

  it('recalculates as values change, reading numbers the way people type them', async () => {
    renderWithTheme(<CalculateTool tool={percentChange} />)
    await retype('To', '1,080')
    await vi.waitFor(() => expect(result('change')).toHaveTextContent('1,250%'))
    expect(result('difference')).toHaveTextContent('1,000')
  })

  it('shows a dash while a field is empty, and field errors', async () => {
    renderWithTheme(<CalculateTool tool={pxToRem} />)
    await vi.waitFor(() => expect(result('rem')).toHaveTextContent('1.5rem'))
    await retype('Pixels', '')
    await vi.waitFor(() => expect(result('rem')).toHaveTextContent('—'))
    await retype('Pixels', '12px')
    expect(await screen.findByText('Enter a number.')).toBeInTheDocument()
    await retype('Root font size', '0')
    expect(await screen.findByText('Enter 0.01 or more.')).toBeInTheDocument()
  })

  it('shows a ToolError message', async () => {
    renderWithTheme(<CalculateTool tool={percentChange} />)
    await retype('From', '0')
    expect(await screen.findByText(/A change from 0 has no percentage/)).toBeInTheDocument()
    expect(result('change')).toHaveTextContent('—')
  })

  it('shows a field only while it says so, and does not wait for a hidden one', async () => {
    renderWithTheme(<CalculateTool tool={aspectRatio} />)
    await vi.waitFor(() => expect(result('newHeight')).toHaveTextContent('720'))
    expect(screen.queryByRole('textbox', { name: 'New height' })).not.toBeInTheDocument()
    // What is typed into a field stays there while the field is hidden.
    await retype('New width', 'wide')
    expect(await screen.findByText('Enter a number.')).toBeInTheDocument()
    expect(result('newHeight')).toHaveTextContent('—')
    await userEvent.click(screen.getByRole('radio', { name: 'Height' }))
    expect(screen.queryByRole('textbox', { name: 'New width' })).not.toBeInTheDocument()
    expect(screen.queryByText('Enter a number.')).not.toBeInTheDocument()
    await vi.waitFor(() => expect(result('newWidth')).toHaveTextContent('1,280'))
    await retype('New height', '')
    await vi.waitFor(() => expect(result('newWidth')).toHaveTextContent('—'))
    await userEvent.click(screen.getByRole('radio', { name: 'Width' }))
    expect(field('New width')).toHaveValue('wide')
  })

  it('shows money with two decimals and copies it without separators', async () => {
    renderWithTheme(<CalculateTool tool={salesTax} />)
    await retype('Price before tax', '12000')
    await vi.waitFor(() => expect(result('total')).toHaveTextContent('12,990.00'))
    expect(result('tax')).toHaveTextContent('990.00')
    const writeText = vi.fn().mockResolvedValue()
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    await userEvent.click(screen.getByRole('button', { name: 'Copy Total' }))
    expect(writeText).toHaveBeenCalledWith('12990.00')
    delete navigator.clipboard
  })

  it('shows unit conversions to ten digits', async () => {
    renderWithTheme(<CalculateTool tool={lengthConverter} />)
    await vi.waitFor(() => expect(result('km')).toHaveTextContent('1.609344 km'))
    expect(result('nmi')).toHaveTextContent('0.8689762419 nmi')
    expect(result('nm')).toHaveTextContent('1,609,344,000,000 nm')
    expect(result('in')).toHaveTextContent('63,360 in')
  })

  it('shows the first example, and loads it on request', async () => {
    renderWithTheme(<CalculateTool tool={pxToRem} />)
    expect(screen.getByText('Pixels: 24px, Root font size: 16px')).toBeInTheDocument()
    expect(screen.getByText('Rem: 1.5rem')).toBeInTheDocument()
    await retype('Pixels', '1')
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    expect(field('Pixels')).toHaveValue('24')
    await vi.waitFor(() => expect(result('rem')).toHaveTextContent('1.5rem'))
  })
  it('gives a result that is a sentence a row of its own', async () => {
    renderWithTheme(<CalculateTool tool={cacheHitRatio} />)
    await vi.waitFor(() => expect(result('ratio')).toHaveTextContent('90%'))
    expect(result('change')).toHaveTextContent(
      'At 95% the origin would answer 500 of these requests instead of 1,000: 50% fewer.',
    )
    expect(result('change').closest('dl > div')).toHaveStyle({ gridColumn: '1 / -1' })
    expect(result('ratio').closest('dl > div')).not.toHaveStyle({ gridColumn: '1 / -1' })
  })
})
