import { buildDocument, documentFields } from '#lib/documents/document.js'

export const fields = documentFields('purchase-order')

/** The purchase order as the page prints it. */
export const build = (values, random, now) => buildDocument('purchase-order', values, now)

export const examples = [
  {
    note: 'An order for office furniture, delivered to another address.',
    values: {
      from: 'Lumen Books GmbH\nKastanienallee 8\n10435 Berlin',
      to: 'Möbelwerk Nord\nHafenstraße 21\n20457 Hamburg',
      shipTo: 'Lumen Books, Lager 2\nIndustriestraße 5\n12099 Berlin',
      number: 'PO-2026-018',
      currency: 'EUR',
      date: '2026-09-14',
      secondDate: '2026-10-05',
      items: [
        { description: 'Desk, 160 cm, birch', quantity: '6', price: '329' },
        { description: 'Office chair', quantity: '6', price: '189.90' },
      ],
      tax: 19,
      taxName: 'VAT',
      notes: 'Deliver on weekdays between 8:00 and 15:00.',
    },
    includes: {
      title: 'Purchase order',
      name: 'Purchase order PO-2026-018',
      parties: [
        { label: 'Buyer', text: 'Lumen Books GmbH\nKastanienallee 8\n10435 Berlin' },
        { label: 'Supplier', text: 'Möbelwerk Nord\nHafenstraße 21\n20457 Hamburg' },
        { label: 'Ship to', text: 'Lumen Books, Lager 2\nIndustriestraße 5\n12099 Berlin' },
      ],
      facts: [
        { label: 'Order number', value: 'PO-2026-018' },
        { label: 'Order date', value: 'September 14, 2026' },
        { label: 'Deliver by', value: 'October 5, 2026' },
      ],
      sums: [
        { label: 'Subtotal', value: '€3,113.40' },
        { label: 'VAT (19%)', value: '€591.55' },
        { label: 'Total', value: '€3,704.95', main: true },
      ],
    },
  },
]

export const invalid = [
  { values: { from: 'A', to: 'B', items: [{ description: 'Desk', quantity: '-2', price: '5' }] } },
]
