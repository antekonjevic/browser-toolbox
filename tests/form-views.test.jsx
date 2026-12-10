// Component tests for the forms that show their result in the standard output
// box, as a grid of numbers or as code with a preview: the page shows the
// example's result after "Try this example". A form with its own way of showing results has a
// View.test.jsx in its folder. The reference tables are tested here too: each
// example's filter leaves the rows it says.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { formatResult } from '#toolkit/format.js'
import { toolFolders } from '../scripts/tool-folders.js'
import { renderWithTheme } from './render.jsx'

const views = import.meta.glob('../src/tools/*/*/View.jsx')
const modules = import.meta.glob('../src/tools/*/*/tool.js')
// Only looked up by name: these test files run on their own.
const ownTests = import.meta.glob('../src/tools/*/*/View.test.jsx')

const forms = []
const references = []
for (const { slug, folder } of toolFolders()) {
  const view = views[`../src/tools/${folder}/View.jsx`]
  if (!view || `../src/tools/${folder}/View.test.jsx` in ownTests) continue
  const module = await modules[`../src/tools/${folder}/tool.js`]()
  if (module.build) forms.push({ slug, module, view })
  if (module.entries) references.push({ slug, module, view })
}

describe.runIf(forms.length > 0)('forms with a standard result', () => {
  it.each(forms)('$slug shows its example', async ({ module, view }) => {
    const { default: View } = await view()
    renderWithTheme(<View />)
    const output = () => screen.getByRole('textbox', { name: module.outputLabel ?? 'Output' })
    const [example] = module.examples
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const results = example.output ?? example.includes
    // A result with parts: numbers in a grid, a text in the output box, a preview, colors.
    if (module.outputs || typeof results === 'object') {
      for (const item of (module.outputs ?? []).filter(({ id }) => id in results)) {
        const shown = document.querySelector(`[data-output="${item.id}"]`)
        await vi.waitFor(() =>
          expect(shown).toHaveTextContent(formatResult(item, results[item.id])),
        )
      }
      if (module.highlightsLabel) {
        const marked = document.querySelector('[data-output="highlights"]')
        expect(marked.textContent).toBe(results.parts.map((part) => part.text).join(''))
        expect(marked.querySelectorAll('mark')).toHaveLength(
          results.parts.filter((part) => part.mark).length,
        )
      }
      if (module.outputLabel) await vi.waitFor(() => expect(output()).toHaveValue(results.text))
      if (results.colors) {
        const shown = [...document.querySelectorAll('[data-output="swatches"] [data-color]')]
        expect(shown.map((swatch) => swatch.dataset.color)).toEqual(
          results.colors.map(({ color }) => color),
        )
      }
      if (module.preview) {
        const frame = document.querySelector('iframe[data-output="preview"]')
        expect(frame.getAttribute('srcdoc')).toContain(results.text)
      }
      return
    }
    if ('output' in example) await vi.waitFor(() => expect(output()).toHaveValue(example.output))
    else await vi.waitFor(() => expect(output().value).toMatch(example.pattern))
  })
})

describe.runIf(references.length > 0)('reference tables', () => {
  it.each(references)('$slug filters its rows', async ({ module, view }) => {
    const { default: View } = await view()
    renderWithTheme(<View />)
    const shown = () => document.querySelectorAll('tr[data-entry]')
    expect(shown()).toHaveLength(module.entries.length)
    const [example] = module.examples
    await userEvent.type(screen.getByRole('textbox', { name: 'Filter' }), example.query)
    expect(shown()).toHaveLength(example.count)
    expect(shown()[0].cells[0]).toHaveTextContent(example.first)
  })
})
