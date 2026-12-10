// Browser steps for find and replace (run by tests/e2e/tools.spec.js).
export default async function findAndReplace({ page, expect }) {
  const box = (name) => page.getByRole('textbox', { name, exact: true })
  const count = page.locator('[data-output="count"]')

  await box('Text').fill('Lovelace, Ada\nHopper, Grace')
  await box('Find').fill('^(\\w+), (\\w+)$')
  await box('Replace with').fill('$2 $1')
  await page.getByRole('switch', { name: /^Regular expression/ }).click()
  await expect(box('Result')).toHaveValue('Ada Lovelace\nGrace Hopper')
  await expect(count).toHaveText('2')

  // A pattern that would run for hours is stopped, and the page stays usable meanwhile.
  await box('Text').fill(`${'a'.repeat(40)}!`)
  await box('Find').fill('(a+)+$')
  await expect(page.locator('[data-tool-error]')).toHaveText(/stopped after 2 seconds/, {
    timeout: 10000,
  })
  await box('Replace with').fill('')
  await box('Find').fill('a+')
  await expect(count).toHaveText('1')
  await expect(box('Result')).toHaveValue('!')
  await expect(page.locator('[data-tool-error]')).toHaveCount(0)
}
