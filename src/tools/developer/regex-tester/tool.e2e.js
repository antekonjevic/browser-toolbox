// Browser steps for the regex tester (run by tests/e2e/tools.spec.js).
export default async function regexTester({ page, expect, expectAccessible }) {
  const box = (name) => page.getByRole('textbox', { name, exact: true })
  const shown = (id) => page.locator(`[data-output="${id}"]`)

  await box('Regular expression').fill('(?<key>\\w+)=(\\d+)')
  await box('Text to test').fill('width=640 height=480 title=none')
  await expect(shown('matches')).toHaveText('2')
  await expect(shown('groups')).toHaveText('2')
  await expect(shown('flags')).toHaveText('g')
  await expect(shown('highlights').locator('mark')).toHaveText(['width=640', 'height=480'])
  await expect(box('Match details')).toHaveValue(
    [
      'Match 1 (index 0, length 9): "width=640"',
      '  Group 1 (key): "width"',
      '  Group 2: "640"',
      'Match 2 (index 10, length 10): "height=480"',
      '  Group 1 (key): "height"',
      '  Group 2: "480"',
    ].join('\n'),
  )
  await expect(box('The pattern, piece by piece')).toHaveValue(/group 1, named "key":/)
  await expectAccessible(page)

  // Without the g flag, only the first match counts.
  const global = page.getByRole('group', { name: 'Flags' }).getByRole('checkbox', {
    name: 'g: every match',
  })
  await page.locator(`label[for="${await global.getAttribute('id')}"]`).click()
  await expect(shown('matches')).toHaveText('1')

  // A pattern written with its slashes brings its own flags.
  await box('Regular expression').fill('/WIDTH/i')
  await expect(shown('flags')).toHaveText('i')
  await expect(shown('highlights').locator('mark')).toHaveText(['width'])

  await box('Regular expression').fill('(')
  await expect(page.locator('[data-tool-error]')).toHaveText(/not valid/)

  // A pattern that would run for hours is stopped, and the page stays usable meanwhile.
  await box('Text to test').fill(`${'a'.repeat(40)}!`)
  await box('Regular expression').fill('(a+)+$')
  await expect(page.locator('[data-tool-error]')).toHaveText(/stopped after 2 seconds/, {
    timeout: 10000,
  })
  await box('Regular expression').fill('a+')
  await expect(shown('matches')).toHaveText('1')
  await expect(page.locator('[data-tool-error]')).toHaveCount(0)

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(shown('matches')).toHaveText('2')
  await expect(shown('highlights').locator('mark')).toHaveText(['2024-03-15', '2024-11-02'])
}
