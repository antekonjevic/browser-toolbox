import { buildDocument, documentFields } from '#lib/documents/document.js'

export const fields = documentFields('quotation')

/** The quotation as the page prints it. */
export const build = (values, random, now) => buildDocument('quotation', values, now)

export const examples = [
  {
    note: 'A quotation for a kitchen, with a 5% discount and 8.25% sales tax.',
    values: {
      from: 'Oak & Iron Joinery\n480 Mill Road\nAustin, TX 78701',
      to: 'Dana Whitfield\n92 Cedar Lane\nAustin, TX 78704',
      number: 'Q-0117',
      date: '2026-05-11',
      secondDate: '2026-06-10',
      items: [
        { description: 'Oak worktop, per metre', quantity: '3.5', price: '240' },
        { description: 'Cabinet doors', quantity: '8', price: '95' },
        { description: 'Fitting', quantity: '1', price: '600' },
      ],
      discount: 5,
      tax: 8.25,
      taxName: 'Sales tax',
      notes: 'Includes delivery. Work starts within three weeks of acceptance.',
    },
    includes: {
      title: 'Quotation',
      name: 'Quotation Q-0117',
      facts: [
        { label: 'Quotation number', value: 'Q-0117' },
        { label: 'Date', value: 'May 11, 2026' },
        { label: 'Valid until', value: 'June 10, 2026' },
      ],
      sums: [
        { label: 'Subtotal', value: '$2,200.00' },
        { label: 'Discount (5%)', value: '-$110.00' },
        { label: 'Sales tax (8.25%)', value: '$172.43' },
        { label: 'Total', value: '$2,262.43', main: true },
      ],
    },
  },
]

export const invalid = [
  { values: { from: 'A', to: 'B', items: [{ description: 'Work', quantity: '1', price: 'tbd' }] } },
  { values: { from: 'A', to: 'B', secondDate: 'next week' } },
]
