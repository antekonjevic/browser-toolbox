// Component tests for the forms that show their result in the standard output
// box: the page shows the example's output after "Try this example". A form
// with its own way of showing results has a View.test.jsx in its folder.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { toolFolders } from '../scripts/tool-folders.js'
import { renderWithTheme } from './render.jsx'

const views = import.meta.glob('../src/tools/*/*/View.jsx')
const modules = import.meta.glob('../src/tools/*/*/tool.js')
// Only looked up by name: these test files run on their own.
const ownTests = import.meta.glob('../src/tools/*/*/View.test.jsx')

const forms = []
for (const { slug, folder } of toolFolders()) {
  const view = views[`../src/tools/${folder}/View.jsx`]
  if (!view || `../src/tools/${folder}/View.test.jsx` in ownTests) continue
  const module = await modules[`../src/tools/${folder}/tool.js`]()
  if (module.build) forms.push({ slug, module, view })
}

describe.runIf(forms.length > 0)('forms with the standard output box', () => {
  it.each(forms)('$slug shows its example', async ({ module, view }) => {
    const { default: View } = await view()
    renderWithTheme(<View />)
    const output = () => screen.getByRole('textbox', { name: module.outputLabel ?? 'Output' })
    const [example] = module.examples
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    if ('output' in example) await vi.waitFor(() => expect(output()).toHaveValue(example.output))
    else await vi.waitFor(() => expect(output().value).toMatch(example.pattern))
  })
})
