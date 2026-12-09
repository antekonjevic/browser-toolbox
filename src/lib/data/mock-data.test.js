import { describe, expect, it } from 'vitest'
import { seededRandom } from '#lib/crypto/random.js'
import { MOCK_COLUMNS, mockPerson, mockRows } from './mock-data.js'

const NOW = new Date('2026-01-01T00:00:00Z')

describe('mockPerson', () => {
  it('has every column, in a believable shape', () => {
    const random = seededRandom(1)
    for (let id = 1; id <= 300; id++) {
      const person = mockPerson(random, NOW, id)
      expect(Object.keys(person)).toEqual(MOCK_COLUMNS.map((column) => column.value))
      expect(person.id).toBe(id)
      expect(person.uuid).toMatch(/^[0-9a-f-]{36}$/)
      expect(person.name).toBe(`${person.firstName} ${person.lastName}`)
      expect(person.email).toMatch(/^[a-z]+\.[a-z]+@example\.(com|org|net)$/)
      expect(person.username).toMatch(/^[a-z]+_[a-z]+\d\d$/)
      expect(person.phone).toMatch(/^\+1 \([2-9]\d\d\) 555-01\d\d$/)
      expect(person.company).toMatch(/^\w+ \w+ (Inc\.|Ltd|LLC|Group|Co\.)$/)
      expect(person.street).toMatch(/^[1-9]\d{0,2} [A-Z]/)
      expect(person.postalCode).toMatch(/^\d{5}$/)
      expect(person.date >= '2021-01-01' && person.date <= '2026-01-01').toBe(true)
      expect(typeof person.active).toBe('boolean')
      expect(person.amount).toBeGreaterThanOrEqual(0)
      expect(person.amount).toBeLessThan(1000)
    }
  })

  it('builds the email from the name without accents or apostrophes', () => {
    const random = seededRandom(1)
    const people = Array.from({ length: 400 }, (_, i) => mockPerson(random, NOW, i))
    const obrien = people.find((person) => person.lastName === 'O’Brien')
    expect(obrien.email).toContain('.obrien@')
    const zoe = people.find((person) => person.firstName === 'Zoë')
    expect(zoe.email).toMatch(/^zoe\./)
  })

  it('keeps the city in its country', () => {
    const random = seededRandom(3)
    const people = Array.from({ length: 300 }, (_, i) => mockPerson(random, NOW, i))
    for (const person of people.filter((one) => one.city === 'Zagreb')) {
      expect(person.country).toBe('Croatia')
    }
    expect(new Set(people.map((person) => person.city)).size).toBeGreaterThan(20)
  })
})

describe('mockRows', () => {
  it('keeps only the chosen columns, in the standard order', () => {
    const rows = mockRows(['email', 'id', 'city'], 3, seededRandom(1), NOW)
    expect(rows).toHaveLength(3)
    expect(Object.keys(rows[0])).toEqual(['id', 'email', 'city'])
    expect(rows.map((row) => row.id)).toEqual([1, 2, 3])
  })
})
