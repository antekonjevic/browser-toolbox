// Browser steps for the chmod calculator (run by tests/e2e/tools.spec.js).
export default async function chmodCalculator({ page, expect, expectAccessible }) {
  const mode = page.getByRole('textbox', { name: 'Mode', exact: true })
  const box = (name) => page.getByRole('checkbox', { name, exact: true })
  const shown = (id) => page.locator(`[data-output="${id}"]`)

  await expect(mode).toHaveValue('644')
  await expect(shown('listing')).toHaveText('rw-r--r--')

  await mode.fill('u=rwx,g=rx,o=')
  await expect(shown('octal')).toHaveText('750')
  await expect(box('Group: execute')).toBeChecked()
  await expect(box('Others: read')).not.toBeChecked()

  await box('Others: read').check({ force: true })
  await box('Others: execute').check({ force: true })
  await expect(mode).toHaveValue('755')
  await expect(shown('command')).toHaveText('chmod 755 FILE')
  await expect(shown('symbolic')).toHaveText('chmod u=rwx,go=rx FILE')
  await expect(shown('words')).toContainText('Others: may read and execute.')
  await expectAccessible(page)

  await box('Sticky bit').check({ force: true })
  await expect(mode).toHaveValue('1755')
  await expect(shown('listing')).toHaveText('rwxr-xr-t')

  await mode.fill('u+x')
  await expect(page.locator('[data-tool-error]')).toHaveText(/Write the whole mode with =/)
  await expect(box('Sticky bit')).toBeChecked()
}
