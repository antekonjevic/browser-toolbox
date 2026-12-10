import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithTheme } from '../../tests/render.jsx'
import { PreviewTool, previewPage } from './PreviewTool.jsx'
import { ToolError } from './tool-error.js'

const tool = {
  fields: [{ id: 'size', type: 'number', label: 'Size', default: 10, min: 1 }],
  outputLabel: 'CSS',
  preview: {},
  build({ size }) {
    if (size === 13) throw new ToolError('Not thirteen.')
    return { text: `.box { width: ${size}px; }`, html: '<div class="box"></div>' }
  },
  examples: [{ values: { size: 20 }, includes: { text: '.box { width: 20px; }' } }],
}
const frame = () => document.querySelector('iframe[data-output="preview"]')

describe('previewPage', () => {
  it('puts the style sheet and the markup in a page of their own', () => {
    const page = previewPage({ text: '.a { color: red; }', html: '<p class="a">Hi</p>' })
    expect(page).toMatch(/^<!doctype html><html lang="en"><head><style>html, body/)
    expect(page).toContain(
      '<style>.a { color: red; }</style></head><body><p class="a">Hi</p></body>',
    )
  })

  it('takes styles for the page around', () => {
    const page = previewPage({
      text: 'p { font-size: 1rem; }',
      html: '<p>Hi</p>',
      stage: 'body { background: #000; }',
    })
    expect(page).toContain(
      'body { background: #000; }</style><style>p { font-size: 1rem; }</style>',
    )
  })

  it('keeps a style sheet from ending its own element', () => {
    const page = previewPage({
      text: 'a::after { content: "</style><p>" }',
      html: '',
      stage: '</style>',
    })
    expect(page.match(/<\/style>/g)).toHaveLength(2)
  })
})

describe('PreviewTool', () => {
  it('shows the code and a preview that can run nothing', async () => {
    renderWithTheme(<PreviewTool tool={tool} />)
    expect(await screen.findByDisplayValue('.box { width: 10px; }')).toBe(
      screen.getByRole('textbox', { name: 'CSS' }),
    )
    expect(frame()).toHaveAttribute('sandbox', '')
    expect(frame()).toHaveAttribute('title', 'Preview')
    expect(frame().getAttribute('srcdoc')).toContain('<style>.box { width: 10px; }</style>')
    expect(frame().style.height).toBe('240px')
    expect(screen.getByRole('button', { name: 'Copy CSS' })).toBeEnabled()
    expect(screen.queryByRole('textbox', { name: 'HTML' })).toBeNull()
  })

  it('follows the form, and shows what is wrong in place of a result', async () => {
    renderWithTheme(<PreviewTool tool={tool} />)
    await screen.findByDisplayValue('.box { width: 10px; }')
    await userEvent.clear(screen.getByRole('textbox', { name: 'Size' }))
    expect(frame()).toBeNull()
    expect(screen.getByText('The preview appears here.')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'CSS' })).toHaveValue('')
    await userEvent.type(screen.getByRole('textbox', { name: 'Size' }), '13')
    expect(await screen.findByText('Not thirteen.')).toBeInTheDocument()
    expect(frame()).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await screen.findByDisplayValue('.box { width: 20px; }')
    expect(frame().getAttribute('srcdoc')).toContain('width: 20px')
  })

  it('shows the markup to copy and the numbers of a tool that has them', async () => {
    const full = {
      ...tool,
      preview: { height: 100, htmlLabel: 'HTML' },
      outputs: [{ id: 'area', label: 'Area', suffix: ' px' }],
      build: ({ size }) => ({ ...tool.build({ size }), area: size * size }),
    }
    renderWithTheme(<PreviewTool tool={full} />)
    expect(await screen.findByDisplayValue('<div class="box"></div>')).toBe(
      screen.getByRole('textbox', { name: 'HTML' }),
    )
    expect(document.querySelector('[data-output="area"]')).toHaveTextContent('100 px')
    expect(frame().style.height).toBe('100px')
    expect(screen.getByRole('button', { name: 'Copy HTML' })).toBeEnabled()
  })
})
