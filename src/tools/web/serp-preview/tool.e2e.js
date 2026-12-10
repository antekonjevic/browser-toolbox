// Browser steps for the SERP preview (run by tests/e2e/tools.spec.js).
export default async function serpPreview({ page, expect, expectAccessible }) {
  const box = (name) => page.getByRole('textbox', { name, exact: true })
  const shown = (id) => page.locator(`[data-output="${id}"]`)

  await expect(
    page.getByText('Enter a title and an address to see the search result.'),
  ).toBeVisible()
  await box('Page title').fill('Handmade Leather Bags and Wallets | Example Shop')
  await box('Page address').fill('www.example.com/bags/leather')
  await box('Meta description').fill(
    'Bags and wallets cut and sewn by hand from full-grain leather.',
  )
  await expect(shown('title')).toHaveText('Handmade Leather Bags and Wallets | Example Shop')
  await expect(shown('site')).toHaveText('example.com')
  await expect(shown('trail')).toHaveText('https://www.example.com › bags › leather')
  await expect(shown('description')).toHaveText(
    'Bags and wallets cut and sewn by hand from full-grain leather.',
  )
  await expect(shown('titleFit')).toHaveText('Fits: 48 characters, about 479 of 600 pixels.')
  await expectAccessible(page)

  // The estimate holds: the title as shown takes one line of the preview.
  const height = () => shown('title').evaluate((node) => node.getBoundingClientRect().height)
  expect(await height()).toBeLessThan(30)

  await box('Page title').fill(
    'The Complete Guide to Choosing, Caring For and Repairing Handmade Leather Bags',
  )
  await expect(shown('title')).toHaveText(
    'The Complete Guide to Choosing, Caring For and Repairing ...',
  )
  await expect(shown('titleFit')).toHaveText(/^Too long: 78 characters, about 760 of 600 pixels/)

  await box('Page address').fill('not an address')
  await expect(page.locator('[data-tool-error]')).toHaveText(/not a full web address/)

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(shown('trail')).toHaveText('https://www.example.com › bags › leather')
}
