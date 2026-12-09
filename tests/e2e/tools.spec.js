// Every tool through the real, built page: the first example works, the
// interface is in the HTML without JavaScript, and tool code that fails to
// load shows the error screen inside the site.
import { existsSync } from 'node:fs'
import { formatResult } from '#toolkit/format.js'
import { countLabel } from '#toolkit/reference.js'
import { toolFolders } from '../../scripts/tool-folders.js'
import { expect, expectAccessible, expectNoProblems, test } from './fixtures.js'

const tools = await Promise.all(
  toolFolders().map(async ({ slug, folder }) => {
    const e2e = new URL(`../../src/tools/${folder}/tool.e2e.js`, import.meta.url)
    return {
      slug,
      meta: (await import(`../../src/tools/${folder}/meta.js`)).default,
      module: await import(`../../src/tools/${folder}/tool.js`),
      e2e: existsSync(e2e) ? (await import(e2e.href)).default : null,
    }
  }),
)

const textbox = (page, name) => page.getByRole('textbox', { name, exact: true })

/** Opens a tool and waits until its interface responds to input. */
async function openTool(page, slug) {
  await page.goto(`/${slug}/`)
  await expect(page.locator('[data-tool-area][data-ready]')).toBeVisible()
}

/** Sets one field the way a person would. */
async function setField(page, field, value) {
  switch (field.type) {
    case 'switch': {
      const box = page.getByRole('switch', { name: field.label, exact: true })
      if ((await box.isChecked()) !== value) await box.click({ force: true })
      return expect(box).toBeChecked({ checked: value })
    }
    case 'select':
      return page.getByRole('combobox', { name: field.label }).selectOption(value)
    case 'segmented': {
      const label = field.data.find((item) => item.value === value).label
      const radio = page
        .getByRole('radiogroup', { name: field.label })
        .getByRole('radio', { name: label, exact: true })
      // Mantine keeps the radio input out of view; people click its label.
      await page.locator(`label[for="${await radio.getAttribute('id')}"]`).click()
      return expect(radio).toBeChecked()
    }
    case 'chips': {
      const group = page.getByRole('group', { name: field.label, exact: true })
      for (const item of field.data) {
        const chip = group.getByRole('checkbox', { name: item.label, exact: true })
        if ((await chip.isChecked()) !== value.includes(item.value)) {
          // Mantine keeps the checkbox out of view; people click its label.
          await page.locator(`label[for="${await chip.getAttribute('id')}"]`).click()
        }
      }
      return
    }
    case 'datetime':
    case 'date':
      return page.getByLabel(field.label, { exact: true }).fill(value)
    default:
      return textbox(page, field.label).fill(String(value))
  }
}

/** The results a page shows by id, written the way the page writes them. */
async function expectResults(page, module, results) {
  for (const output of module.outputs.filter(({ id }) => id in results)) {
    await expect(page.locator(`[data-output="${output.id}"]`)).toHaveText(
      formatResult(output, results[output.id]),
    )
  }
  if (module.highlightsLabel) {
    await expect(page.locator('[data-output="highlights"] mark')).toHaveCount(
      results.parts.filter((part) => part.mark).length,
    )
  }
  if (module.outputLabel) {
    await expect(textbox(page, module.outputLabel)).toHaveValue(results.text)
  }
}

async function setFields(page, fields, values = {}) {
  for (const field of fields) {
    if (field.id in values) await setField(page, field, values[field.id])
  }
}

for (const { slug, meta, module, e2e } of tools) {
  test.describe(slug, () => {
    test('the first example works through the page', async ({ page, problems }) => {
      await openTool(page, slug)
      const example = module.examples?.[0]

      if (meta.kind === 'transform') {
        await setFields(page, module.options ?? [], example.options)
        await textbox(page, module.inputLabel ?? 'Input').fill(example.input)
        const output = textbox(page, module.outputLabel ?? 'Output')
        if (module.again) {
          // Random output: it has the example's shape, before and after running again.
          await expect(output).toHaveValue(example.pattern)
          await page.getByRole('button', { name: module.again }).click()
          await expect(output).toHaveValue(example.pattern)
        } else {
          await expect(output).toHaveValue(example.output)
        }
      }
      if (meta.kind === 'generate') {
        await setFields(page, module.options ?? [], example.options)
        const output = textbox(page, module.outputLabel ?? 'Output')
        await expect(output).toHaveValue(example.pattern)
        if (module.again === false) {
          await expect(page.getByRole('button', { name: 'Generate again' })).toHaveCount(0)
        } else {
          const first = await output.inputValue()
          await page.getByRole('button', { name: 'Generate again' }).click()
          await expect(output).not.toHaveValue(first)
          await expect(output).toHaveValue(example.pattern)
        }
      }
      // A form that shows numbers in a grid.
      if (meta.kind === 'custom' && module.outputs && !e2e) {
        await setFields(page, module.fields, example.values)
        await expectResults(page, module, example.output ?? example.includes)
        await expectAccessible(page)
      }
      // A form with the standard output box; other forms bring their own steps.
      if (meta.kind === 'custom' && module.build && !module.outputs && !e2e) {
        await setFields(page, module.fields, example.values)
        const output = textbox(page, module.outputLabel ?? 'Output')
        if (module.again) {
          await expect(output).toHaveValue(example.pattern)
          await page.getByRole('button', { name: module.again }).click()
          await expect(output).toHaveValue(example.pattern)
        } else {
          await expect(output).toHaveValue(example.output ?? example.pattern)
        }
        await expectAccessible(page)
      }
      if (meta.kind === 'calculate') {
        await setFields(page, module.inputs, example.values)
        for (const output of module.outputs) {
          await expect(page.locator(`[data-output="${output.id}"]`)).toHaveText(
            formatResult(output, example.results[output.id]),
          )
        }
      }
      // A table to look things up in: the filter leaves the rows the example says.
      if (meta.kind === 'custom' && module.entries && !e2e) {
        const shown = page.locator('tr[data-entry]')
        await expect(shown).toHaveCount(module.entries.length)
        await textbox(page, 'Filter').fill(example.query)
        await expect(shown).toHaveCount(example.count)
        await expect(shown.first().locator('td').first()).toHaveText(example.first)
        await expect(page.locator('[data-output="count"]')).toHaveText(
          countLabel(example.count, module.entries.length, module.noun),
        )
        await expectAccessible(page)
      }
      if (e2e) await e2e({ page, expect, expectAccessible })

      expectNoProblems(problems)
    })

    const form = meta.kind === 'custom' && module.build && !e2e
    if (meta.kind === 'transform' || meta.kind === 'calculate' || form) {
      test('"Try this example" loads the first example', async ({ page }) => {
        await openTool(page, slug)
        await page.getByRole('button', { name: 'Try this example' }).click()
        const example = module.examples[0]
        if (meta.kind === 'custom' && module.outputs) {
          await expectResults(page, module, example.output ?? example.includes)
        } else if (meta.kind === 'transform' || form) {
          await expect(textbox(page, module.outputLabel ?? 'Output')).toHaveValue(
            example.output ?? example.pattern,
          )
        } else {
          for (const output of module.outputs) {
            await expect(page.locator(`[data-output="${output.id}"]`)).toHaveText(
              formatResult(output, example.results[output.id]),
            )
          }
        }
      })
    }

    test('the interface is in the page without JavaScript', async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false })
      const page = await context.newPage()
      await page.goto(`/${slug}/`)
      await expect(page.locator('[data-tool-area]')).toBeVisible()
      await expect(page.getByLabel('Loading the tool')).toHaveCount(0)
      const defaults = Object.fromEntries(
        (module.fields ?? []).map((field) => [field.id, field.default]),
      )
      const fields =
        meta.kind === 'calculate'
          ? module.inputs
          : meta.kind === 'custom'
            ? (module.fields ?? []).filter((field) => !field.show || field.show(defaults))
            : (module.options ?? [])
      for (const field of fields) {
        await expect(page.getByText(field.label, { exact: true }).first()).toBeVisible()
      }
      if (meta.kind === 'transform') {
        await expect(textbox(page, module.inputLabel ?? 'Input')).toBeVisible()
      }
      await context.close()
    })
  })
}

test.describe('tool code that fails to load', () => {
  // Without the service worker, so the blocked files can't come from its store.
  test.use({ serviceWorkers: 'block' })

  /** Blocks tool code and counts how often each file is asked for. */
  async function blockToolCode(page) {
    const requests = new Map()
    await page.route('**/assets/tool-*.js', (route) => {
      const url = route.request().url()
      requests.set(url, (requests.get(url) ?? 0) + 1)
      return route.abort()
    })
    return requests
  }

  test('shows the error screen inside the site, once, and works after Reload', async ({ page }) => {
    const requests = await blockToolCode(page)
    await page.goto('/base64-encode/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page could not load')
    await expect(page.getByRole('navigation', { name: 'Tools', exact: true })).toBeVisible()
    // React retries a failed render; each retry must not download again.
    await page.waitForTimeout(500)
    expect([...requests.values()].every((count) => count === 1)).toBe(true)

    await page.unroute('**/assets/tool-*.js')
    await page.getByRole('button', { name: 'Reload' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Base64 encode')
    await expect(page.locator('[data-tool-area][data-ready]')).toBeVisible()
  })

  test('tries again when the tool is opened later', async ({ page }) => {
    await page.goto('/')
    await blockToolCode(page)
    const sidebar = page.getByRole('navigation', { name: 'Tools', exact: true })
    await sidebar.getByRole('link', { name: 'Base64 encode' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page could not load')

    await page.unroute('**/assets/tool-*.js')
    await sidebar.getByRole('link', { name: 'Base64 decode' }).click()
    await expect(page.locator('[data-tool-area][data-ready]')).toBeVisible()
    await sidebar.getByRole('link', { name: 'Base64 encode' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Base64 encode')
    await expect(page.locator('[data-tool-area][data-ready]')).toBeVisible()
  })
})
