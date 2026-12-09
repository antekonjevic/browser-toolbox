// Browser steps for the IAM policy visualizer (run by tests/e2e/tools.spec.js).
export default async function iamPolicyVisualizer({ page, expect, expectAccessible }) {
  const policy = page.getByRole('textbox', { name: 'Policy (JSON)', exact: true })
  const shown = (id) => page.locator(`[data-output="${id}"]`)

  await policy.fill(
    JSON.stringify({
      Version: '2012-10-17',
      Statement: [
        {
          Sid: 'PublicRead',
          Effect: 'Allow',
          Principal: '*',
          Action: 's3:GetObject',
          Resource: 'arn:aws:s3:::site/*',
        },
        { Effect: 'Deny', Principal: '*', Action: 's3:*', Resource: 'arn:aws:s3:::site/private/*' },
      ],
    }),
  )
  await expect(shown('statements')).toHaveText('2')
  await expect(shown('allows')).toHaveText('1')
  await expect(shown('denies')).toHaveText('1')
  await expect(shown('risks')).toHaveText('1')
  await expect(page.getByRole('textbox', { name: 'In plain words', exact: true })).toHaveValue(
    [
      '1. Anyone is allowed s3:GetObject on arn:aws:s3:::site/*.',
      '2. Anyone is denied s3:* on arn:aws:s3:::site/private/*.',
    ].join('\n'),
  )
  await expect(shown('notes')).toHaveText(/Statement 1 allows anyone.*the resource is public/)
  await expect(shown('rows').locator('tbody tr')).toHaveCount(2)
  await expect(shown('rows').locator('tbody tr').first()).toContainText('PublicRead')
  await expectAccessible(page)

  await policy.fill('{"Statement": [{"Effect": "Maybe", "Action": "s3:GetObject"}]}')
  await expect(page.locator('[data-tool-error]')).toHaveText(
    'Statement 1 needs an Effect of "Allow" or "Deny"; it has "Maybe".',
  )

  await page.getByRole('button', { name: 'Try this example' }).click()
  await expect(shown('statements')).toHaveText('2')
  await expect(shown('rows').locator('tbody tr').first()).toContainText('ReadReports')
  await expectAccessible(page)
}
