import { buildDocument, documentFields } from '#lib/documents/document.js'

export const fields = documentFields('invoice')

/** The invoice as the page prints it. */
export const build = (values, random, now) => buildDocument('invoice', values, now)

export const examples = [
  {
    note: 'An invoice for two services, with 20% VAT.',
    values: {
      from: 'Northwind Studio\n12 Harbour Street\nBristol BS1 4RW',
      to: 'Acme Ltd\n1 Market Square\nLeeds LS1 5AB',
      number: 'INV-0042',
      currency: 'GBP',
      date: '2026-03-02',
      secondDate: '2026-04-01',
      items: [
        { description: 'Website design', quantity: '1', price: '1800' },
        { description: 'Hosting, per month', quantity: '12', price: '14.50' },
      ],
      tax: 20,
      taxName: 'VAT',
      notes: 'Payment within 30 days by bank transfer.',
    },
    output: {
      title: 'Invoice',
      name: 'Invoice INV-0042',
      facts: [
        { label: 'Invoice number', value: 'INV-0042' },
        { label: 'Invoice date', value: 'March 2, 2026' },
        { label: 'Due date', value: 'April 1, 2026' },
      ],
      parties: [
        { label: 'From', text: 'Northwind Studio\n12 Harbour Street\nBristol BS1 4RW' },
        { label: 'Bill to', text: 'Acme Ltd\n1 Market Square\nLeeds LS1 5AB' },
      ],
      lines: [
        { description: 'Website design', quantity: '1', price: '£1,800.00', amount: '£1,800.00' },
        { description: 'Hosting, per month', quantity: '12', price: '£14.50', amount: '£174.00' },
      ],
      sums: [
        { label: 'Subtotal', value: '£1,974.00' },
        { label: 'VAT (20%)', value: '£394.80' },
        { label: 'Amount due', value: '£2,368.80', main: true },
      ],
      notes: 'Payment within 30 days by bank transfer.',
    },
  },
]

export const invalid = [
  {
    values: { from: 'A', to: 'B', items: [{ description: 'Work', quantity: 'many', price: '5' }] },
  },
  { values: { from: 'A', to: 'B', date: '31/03/2026' } },
]
