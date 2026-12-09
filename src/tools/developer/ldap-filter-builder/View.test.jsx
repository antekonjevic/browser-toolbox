import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithTheme } from '../../../../tests/render.jsx'
import LdapFilterBuilder from './View.jsx'

const output = () => screen.getByRole('textbox', { name: 'LDAP filter' })
const box = (name) => screen.getByRole('textbox', { name })
const rows = () => document.querySelectorAll('[data-condition]')

describe('LdapFilterBuilder', () => {
  it('starts with a filter, and follows the rows', async () => {
    renderWithTheme(<LdapFilterBuilder />)
    await vi.waitFor(() => expect(output()).toHaveValue('(&(objectClass=person)(mail=*))'))
    expect(box('Value, condition 2')).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Add a condition' }))
    expect(rows()).toHaveLength(3)
    // An empty row is not a condition yet.
    expect(output()).toHaveValue('(&(objectClass=person)(mail=*))')
    await userEvent.type(box('Attribute, condition 3'), 'cn')
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Comparison, condition 3' }),
      'starts',
    )
    await userEvent.type(box('Value, condition 3'), 'Ada (L)')
    await vi.waitFor(() =>
      expect(output()).toHaveValue('(&(objectClass=person)(mail=*)(cn=Ada \\28L\\29*))'),
    )

    await userEvent.click(screen.getByRole('radio', { name: 'Any condition (OR)' }))
    await vi.waitFor(() => expect(output().value.startsWith('(|')).toBe(true))

    await userEvent.click(screen.getByRole('button', { name: 'Remove condition 2' }))
    await vi.waitFor(() =>
      expect(output()).toHaveValue('(|(objectClass=person)(cn=Ada \\28L\\29*))'),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Remove condition 1' }))
    expect(rows()).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Remove condition 1' })).toBeDisabled()
    await vi.waitFor(() => expect(output()).toHaveValue('(cn=Ada \\28L\\29*)'))
  })

  it('says which condition is wrong, and shows the example', async () => {
    renderWithTheme(<LdapFilterBuilder />)
    await userEvent.type(box('Attribute, condition 1'), ' name')
    expect(
      await screen.findByText(/Condition 1: “objectClass name” is not an attribute name/),
    ).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Try this example' }))
    await vi.waitFor(() => expect(output()).toHaveValue('(&(objectClass=person)(cn=Ada*)(mail=*))'))
    expect(rows()).toHaveLength(3)
  })
})
