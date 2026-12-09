import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import IamPolicyVisualizer from './View.jsx'
import { examples } from './tool.js'

const shown = (id) => document.querySelector(`[data-output="${id}"]`)
const policy = () => screen.getByRole('textbox', { name: 'Policy (JSON)' })

describe('IamPolicyVisualizer', () => {
  it('shows the statements of the example in words and in a table', async () => {
    renderWithTheme(<IamPolicyVisualizer />)
    expect(shown('rows')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    const [{ output }] = examples
    await vi.waitFor(() => expect(shown('statements')).toHaveTextContent('2'))
    expect(screen.getByRole('textbox', { name: 'In plain words' })).toHaveValue(output.text)
    const rows = within(shown('rows')).getAllByRole('row')
    expect(rows).toHaveLength(3)
    expect(rows[1]).toHaveTextContent(
      'ReadReportsAllow(the identity it is attached to)s3:GetObjects3:ListBucketarn:aws:s3:::reportsarn:aws:s3:::reports/*aws:SourceIp is in 203.0.113.0/24',
    )
    expect(rows[2]).toHaveTextContent(
      'NoDeletesDeny(the identity it is attached to)s3:DeleteObject*—',
    )
    // Nothing risky in this policy.
    expect(shown('notes')).toBeNull()
    expect(shown('risks')).toHaveTextContent('0')
  })

  it('lists what is risky, and numbers statements without a Sid', async () => {
    renderWithTheme(<IamPolicyVisualizer />)
    await userEvent.click(policy())
    await userEvent.paste('{"Statement": {"Effect": "Allow", "Action": "*", "Resource": "*"}}')
    await vi.waitFor(() => expect(shown('risks')).toHaveTextContent('2'))
    expect(shown('notes')).toHaveTextContent('full administrator access')
    expect(within(shown('rows')).getAllByRole('row')[1]).toHaveTextContent('1Allow')
  })
})
