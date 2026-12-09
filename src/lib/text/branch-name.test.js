import { describe, expect, it } from 'vitest'
import { branchName } from './branch-name.js'

describe('branchName', () => {
  it('turns a title into lowercase words joined by hyphens', () => {
    expect(branchName('Add login page')).toBe('add-login-page')
    expect(branchName('  Fix: crash on "Save" (again!)  ')).toBe('fix-crash-on-save-again')
    expect(branchName("Don't lose the user’s draft")).toBe('dont-lose-the-users-draft')
    expect(branchName('Añadir página de café')).toBe('anadir-pagina-de-cafe')
    expect(branchName('Upgrade to v2.0')).toBe('upgrade-to-v2-0')
  })

  it('adds the type and the ticket', () => {
    expect(branchName('Add login', { type: 'feature' })).toBe('feature/add-login')
    expect(branchName('Add login', { type: 'bugfix', ticket: 'PROJ-12' })).toBe(
      'bugfix/PROJ-12-add-login',
    )
    expect(branchName('Add login', { ticket: ' #482 ' })).toBe('482-add-login')
    expect(branchName('Add login', { ticket: 'ab 12', separator: '_' })).toBe('ab-12_add_login')
  })

  it('cuts at a word boundary to fit the maximum length', () => {
    const title = 'Refactor the payment service to support multiple currencies'
    expect(branchName(title, { maxLength: 30 })).toBe('refactor-the-payment-service')
    expect(branchName(title, { type: 'chore', maxLength: 30 })).toBe('chore/refactor-the-payment')
    expect(branchName('Supercalifragilisticexpialidocious', { maxLength: 10 })).toBe('supercalif')
  })

  it('explains what it cannot do', () => {
    expect(() => branchName('?!')).toThrow('Enter a title with at least one letter or digit.')
    expect(() =>
      branchName('Add login', { type: 'feature', ticket: 'PROJ-1234', maxLength: 10 }),
    ).toThrow('leave no room for the title')
  })
})
