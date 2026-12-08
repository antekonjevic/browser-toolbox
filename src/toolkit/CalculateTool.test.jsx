import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import * as percentChange from '../tools/calculators/percent-change-calculator/tool.js'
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

  it('shows the first example, and loads it on request', async () => {
    renderWithTheme(<CalculateTool tool={pxToRem} />)
    expect(screen.getByText('Pixels: 24px, Root font size: 16px')).toBeInTheDocument()
    expect(screen.getByText('Rem: 1.5rem')).toBeInTheDocument()
    await retype('Pixels', '1')
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    expect(field('Pixels')).toHaveValue('24')
    await vi.waitFor(() => expect(result('rem')).toHaveTextContent('1.5rem'))
  })
})
