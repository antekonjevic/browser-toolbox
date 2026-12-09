// Browser steps for the LDAP filter builder (run by tests/e2e/tools.spec.js).
export default async function ldapFilterBuilder({ page, expect, expectAccessible }) {
  const output = page.getByRole('textbox', { name: 'LDAP filter', exact: true })
  const box = (name) => page.getByRole('textbox', { name, exact: true })
  const comparison = (row) => page.getByRole('combobox', { name: `Comparison, condition ${row}` })

  await expect(output).toHaveValue('(&(objectClass=person)(mail=*))')

  await page.getByRole('button', { name: 'Add a condition' }).click()
  await box('Attribute, condition 3').fill('memberOf')
  await comparison(3).selectOption('nested')
  await box('Value, condition 3').fill('CN=Staff (EU),DC=example,DC=com')
  await expect(output).toHaveValue(
    '(&(objectClass=person)(mail=*)(memberOf:1.2.840.113556.1.4.1941:=CN=Staff \\28EU\\29,DC=example,DC=com))',
  )
  await expectAccessible(page)

  await comparison(2).selectOption('absent')
  const none = page
    .getByRole('radiogroup', { name: 'An entry must match' })
    .getByRole('radio', { name: 'No condition (NOT)', exact: true })
  await page.locator(`label[for="${await none.getAttribute('id')}"]`).click()
  await page.getByRole('button', { name: 'Remove condition 3' }).click()
  await expect(output).toHaveValue('(!(|(objectClass=person)(!(mail=*))))')

  await page.getByRole('switch', { name: 'One condition per line' }).click({ force: true })
  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(output).toHaveValue('(&(objectClass=person)(cn=Ada*)(mail=*))')

  await box('Attribute, condition 2').fill('common name')
  await expect(page.locator('[data-tool-error]')).toHaveText(
    /Condition 2: “common name” is not an attribute name/,
  )
}
