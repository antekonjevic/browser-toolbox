// Browser steps for the time card calculator (run by tests/e2e/tools.spec.js).
export default async function timeCardCalculator({ page, expect, expectAccessible }) {
  const result = (id) => page.locator(`[data-output="${id}"]`)
  const breakdown = page.getByRole('textbox', { name: 'Each shift', exact: true })

  await expect(result('total')).toHaveText('40:00')
  await expect(result('pay')).toHaveText('No hourly pay given')
  await expect(page.locator('[data-shift]')).toHaveCount(5)

  await page.getByLabel('End, shift 5').fill('13:00')
  await page.getByRole('textbox', { name: 'Break in minutes, shift 5' }).fill('')
  await expect(result('total')).toHaveText('36:00')
  await page.getByRole('textbox', { name: 'Hourly pay (optional)', exact: true }).fill('20')
  await expect(result('pay')).toHaveText('720.00')
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Add a shift' }).click()
  await page.getByLabel('Start, shift 6').fill('22:00')
  await expect(page.locator('[data-tool-error]')).toHaveText(
    'Shift 6 needs both a start and an end.',
  )
  await page.getByLabel('End, shift 6').fill('06:00')
  await expect(result('total')).toHaveText('44:00')
  await expect(breakdown).toHaveValue(
    /Shift 6: 22:00 to 06:00 the next day = 8:00 \(8\.00 hours\)$/,
  )

  await page.getByRole('button', { name: 'Remove shift 6' }).click()
  await expect(result('total')).toHaveText('36:00')

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(result('total')).toHaveText('28:45')
  await expect(result('pay')).toHaveText('646.88')
  await expect(page.locator('[data-shift]')).toHaveCount(4)
}
