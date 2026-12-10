import { describe, expect, it } from 'vitest'
import { defaultValues } from '#toolkit/fields.js'
import { fields, schema } from './tool.js'

const make = (values) => schema({ ...defaultValues(fields), ...values })

describe('schema', () => {
  it('writes a product with its offer', () => {
    expect(
      make({
        type: 'product',
        name: 'Trail shoe',
        description: 'Light and grippy.',
        image: 'https://example.com/shoe.jpg',
        url: 'https://example.com/shoe',
        sku: 'TS-1',
        brand: 'Peak',
        price: '89.50',
        currency: 'eur',
        availability: 'PreOrder',
      }),
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: 'Trail shoe',
      description: 'Light and grippy.',
      image: 'https://example.com/shoe.jpg',
      url: 'https://example.com/shoe',
      sku: 'TS-1',
      brand: { '@type': 'Brand', name: 'Peak' },
      offers: {
        '@type': 'Offer',
        price: '89.50',
        priceCurrency: 'EUR',
        availability: 'https://schema.org/PreOrder',
      },
    })
    expect(make({ type: 'product', name: 'Plain' }).offers).toBeUndefined()
  })

  it('writes a local business with its address', () => {
    expect(
      make({
        type: 'localBusiness',
        name: 'Blue Bottle Bakery',
        telephone: '+385 1 555 0100',
        priceRange: '$$',
        street: 'Ilica 1',
        city: 'Zagreb',
        postalCode: '10000',
        country: 'HR',
      }),
    ).toMatchObject({
      '@type': 'LocalBusiness',
      telephone: '+385 1 555 0100',
      priceRange: '$$',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Ilica 1',
        addressLocality: 'Zagreb',
        postalCode: '10000',
        addressCountry: 'HR',
      },
    })
    expect(make({ type: 'localBusiness', name: 'No address' }).address).toBeUndefined()
  })

  it('writes an organization and a person with their profile links', () => {
    expect(
      make({
        type: 'organization',
        name: 'Example Ltd',
        logo: 'https://example.com/logo.png',
        sameAs: 'https://github.com/example\nhttps://www.linkedin.com/company/example',
      }),
    ).toMatchObject({
      '@type': 'Organization',
      logo: 'https://example.com/logo.png',
      sameAs: ['https://github.com/example', 'https://www.linkedin.com/company/example'],
    })
    expect(
      make({ type: 'person', name: 'Ana Horvat', jobTitle: 'Baker', worksFor: 'Blue Bottle' }),
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Ana Horvat',
      jobTitle: 'Baker',
      worksFor: { '@type': 'Organization', name: 'Blue Bottle' },
    })
    expect(() => make({ type: 'person', name: 'x', sameAs: 'github' })).toThrow(
      '“github” is not a full web address',
    )
  })

  it('writes an event with its place', () => {
    expect(
      make({
        type: 'event',
        name: 'Bread workshop',
        startDate: '2026-12-08T19:00',
        endDate: '2026-12-08T22:00+01:00',
        venue: 'The bakery',
        city: 'Zagreb',
      }),
    ).toMatchObject({
      '@type': 'Event',
      startDate: '2026-12-08T19:00',
      endDate: '2026-12-08T22:00+01:00',
      location: {
        '@type': 'Place',
        name: 'The bakery',
        address: { '@type': 'PostalAddress', addressLocality: 'Zagreb' },
      },
    })
    expect(
      make({ type: 'event', name: 'Online', startDate: '2026-12-08' }).location,
    ).toBeUndefined()
    expect(
      make({ type: 'event', name: 'x', startDate: '2026-12-08', city: 'Split' }).location,
    ).toEqual({ '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: 'Split' } })
  })

  it('numbers the breadcrumbs', () => {
    expect(
      make({
        type: 'breadcrumbs',
        trail: 'Home | https://example.com/\nShoes | Trail | https://example.com/shoes/trail',
      }).itemListElement,
    ).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://example.com/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Shoes | Trail',
        item: 'https://example.com/shoes/trail',
      },
    ])
  })

  it('shows each type only its own fields', () => {
    const shown = (type) =>
      fields.filter((field) => !field.show || field.show({ type })).map((field) => field.id)
    expect(shown('faq')).toEqual(['type', 'questions'])
    expect(shown('breadcrumbs')).toEqual(['type', 'trail'])
    expect(shown('article')).toContain('headline')
    expect(shown('article')).not.toContain('name')
    expect(shown('product')).toContain('availability')
  })
})
