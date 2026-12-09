import { describe, expect, it } from 'vitest'
import { defaultValues } from '#toolkit/fields.js'
import { CITATION_FIELDS, apa, chicago, citation, mla, readAuthors, readDate } from './citations.js'

const defaults = defaultValues(CITATION_FIELDS)
/** The citation with italics marked by asterisks. */
const marked = (style, values) =>
  style({ ...defaults, ...values })
    .map((run) => (run.italic ? `*${run.text}*` : run.text))
    .join('')

const BOOK = {
  source: 'book',
  authors: 'Jane Austen',
  title: 'Pride and Prejudice',
  publisher: 'Penguin Classics',
  date: '2003',
}
const SECOND_EDITION = {
  source: 'book',
  authors: 'Strunk, William\nE. B. White',
  title: 'The Elements of Style',
  publisher: 'Pearson',
  edition: '4th',
  date: '1999',
}
const ARTICLE = {
  source: 'journal',
  authors: 'Watson, James D.\nFrancis H. C. Crick',
  title: 'Molecular structure of nucleic acids',
  journal: 'Nature',
  volume: '171',
  issue: '4356',
  pages: '737-738',
  date: '1953',
  url: '10.1038/171737a0',
}
const PAGE = {
  source: 'website',
  authors: '"World Health Organization"',
  title: 'Physical activity',
  site: 'WHO',
  date: '2024-06-26',
  url: 'https://www.who.int/physical-activity',
  accessed: '2026-12-08',
}

describe('readAuthors', () => {
  it('reads people either way round, and organizations in quotes', () => {
    expect(
      readAuthors('Jane Austen\nAusten, Jane\n"World Health Organization"\n“ACME”\nPlato'),
    ).toEqual([
      { first: 'Jane', last: 'Austen' },
      { first: 'Jane', last: 'Austen' },
      { name: 'World Health Organization' },
      { name: 'ACME' },
      { name: 'Plato' },
    ])
    expect(readAuthors('King, Martin Luther, Jr.\nGabriel García Márquez')).toEqual([
      { first: 'Martin Luther, Jr.', last: 'King' },
      { first: 'Gabriel García', last: 'Márquez' },
    ])
    expect(readAuthors(' \n')).toEqual([])
  })
})

describe('readDate', () => {
  it('reads a year, a month or a day', () => {
    expect(readDate('2026', 'x')).toEqual({ year: 2026, month: undefined, day: undefined })
    expect(readDate(' 2026-2 ', 'x')).toEqual({ year: 2026, month: 2, day: undefined })
    expect(readDate('2024-02-29', 'x')).toEqual({ year: 2024, month: 2, day: 29 })
    expect(readDate('', 'x')).toBeNull()
  })

  it.each(['last year', '26', '2026-13', '2026-00', '2026-02-30', '2026-12-08T10:00'])(
    'refuses %j',
    (text) => {
      expect(() => readDate(text, 'The date published')).toThrow(
        'The date published must be a year (2026), a month (2026-12) or a day (2026-12-08).',
      )
    },
  )
})

describe('APA', () => {
  it('cites a book', () => {
    expect(marked(apa, BOOK)).toBe('Austen, J. (2003). *Pride and Prejudice*. Penguin Classics.')
    expect(marked(apa, SECOND_EDITION)).toBe(
      'Strunk, W., & White, E. B. (1999). *The Elements of Style* (4th ed.). Pearson.',
    )
  })

  it('cites a journal article, with the volume in italics and the DOI as a link', () => {
    expect(marked(apa, ARTICLE)).toBe(
      'Watson, J. D., & Crick, F. H. C. (1953). Molecular structure of nucleic acids. *Nature, 171*(4356), 737–738. https://doi.org/10.1038/171737a0',
    )
    expect(marked(apa, { ...ARTICLE, authors: 'Jean-Paul Sartre', issue: '', url: '' })).toBe(
      'Sartre, J.-P. (1953). Molecular structure of nucleic acids. *Nature, 171*, 737–738.',
    )
    expect(marked(apa, { source: 'journal', title: 'Is it so?', journal: 'Mind' })).toBe(
      'Is it so? (n.d.). *Mind*.',
    )
    expect(marked(apa, { source: 'journal', title: 'Alone' })).toBe('Alone. (n.d.).')
  })

  it('cites a web page with its full date', () => {
    expect(marked(apa, PAGE)).toBe(
      'World Health Organization. (2024, June 26). *Physical activity*. WHO. https://www.who.int/physical-activity',
    )
    expect(marked(apa, { ...PAGE, date: '2024-06', site: '' })).toBe(
      'World Health Organization. (2024, June). *Physical activity*. https://www.who.int/physical-activity',
    )
  })

  it('names up to twenty authors, and puts the title first when there are none', () => {
    expect(marked(apa, { ...BOOK, authors: 'A One\nB Two\nC Three' })).toMatch(
      /^One, A\., Two, B\., & Three, C\. \(2003\)/,
    )
    const many = Array.from({ length: 22 }, (_, i) => `Ann Author${i + 1}`).join('\n')
    expect(marked(apa, { ...BOOK, authors: many })).toMatch(
      /Author19, A\., … Author22, A\. \(2003\)/,
    )
    expect(marked(apa, { ...BOOK, authors: '' })).toBe(
      '*Pride and Prejudice*. (2003). Penguin Classics.',
    )
    expect(marked(apa, { ...BOOK, authors: 'Plato\nAusten', title: 'Who?' })).toBe(
      'Plato, & Austen. (2003). *Who?* Penguin Classics.',
    )
    // A family name alone, written with its comma, has no initials to add.
    expect(marked(apa, { ...BOOK, authors: 'Austen,' })).toMatch(/^Austen\. \(2003\)\. /)
  })
})

describe('MLA', () => {
  it('cites a book', () => {
    expect(marked(mla, BOOK)).toBe('Austen, Jane. *Pride and Prejudice*. Penguin Classics, 2003.')
    expect(marked(mla, SECOND_EDITION)).toBe(
      'Strunk, William, and E. B. White. *The Elements of Style*. 4th ed., Pearson, 1999.',
    )
    expect(marked(mla, { source: 'book', title: 'Bare' })).toBe('*Bare*.')
    expect(
      marked(mla, { ...BOOK, authors: 'A One\nB Two\nC Three', url: 'https://example.com/b' }),
    ).toBe('One, A, et al. *Pride and Prejudice*. Penguin Classics, 2003. https://example.com/b.')
  })

  it('cites a journal article', () => {
    expect(marked(mla, ARTICLE)).toBe(
      'Watson, James D., and Francis H. C. Crick. “Molecular structure of nucleic acids.” *Nature*, vol. 171, no. 4356, 1953, pp. 737–738. https://doi.org/10.1038/171737a0.',
    )
    expect(
      marked(mla, { source: 'journal', title: 'Is it so?', journal: 'Mind', pages: '12' }),
    ).toBe('“Is it so?” *Mind*, p. 12.')
    expect(marked(mla, { source: 'journal', title: 'Alone', journal: 'Mind' })).toBe(
      '“Alone.” *Mind*.',
    )
    expect(marked(mla, { source: 'journal', title: 'Alone', volume: '3' })).toBe('“Alone.” Vol. 3.')
    expect(marked(mla, { source: 'journal', title: 'Alone' })).toBe('“Alone.”')
  })

  it('cites a web page, with short months and the day it was read', () => {
    expect(marked(mla, PAGE)).toBe(
      'World Health Organization. “Physical activity.” *WHO*, 26 June 2024, https://www.who.int/physical-activity. Accessed 8 Dec. 2026.',
    )
    expect(marked(mla, { ...PAGE, site: '', url: '', date: '2021-09', accessed: '' })).toBe(
      'World Health Organization. “Physical activity.” Sept. 2021.',
    )
  })
})

describe('Chicago', () => {
  it('cites a book', () => {
    expect(marked(chicago, BOOK)).toBe(
      'Austen, Jane. *Pride and Prejudice*. Penguin Classics, 2003.',
    )
    expect(marked(chicago, SECOND_EDITION)).toBe(
      'Strunk, William, and E. B. White. *The Elements of Style*. 4th ed. Pearson, 1999.',
    )
    expect(marked(chicago, { source: 'book', title: 'Bare' })).toBe('*Bare*.')
  })

  it('names up to ten authors', () => {
    expect(marked(chicago, { ...BOOK, authors: 'A One\nB Two\nC Three' })).toMatch(
      /^One, A, B Two, and C Three\. /,
    )
    expect(marked(chicago, { ...BOOK, authors: '"WHO"\n"UNICEF"' })).toMatch(/^WHO and UNICEF\. /)
    const many = Array.from({ length: 11 }, (_, i) => `Ann Author${i + 1}`).join('\n')
    expect(marked(chicago, { ...BOOK, authors: many })).toMatch(
      /^Author1, Ann, Ann Author2, .*, Ann Author7, et al\. \*Pride/,
    )
  })

  it('cites a journal article', () => {
    expect(marked(chicago, ARTICLE)).toBe(
      'Watson, James D., and Francis H. C. Crick. “Molecular structure of nucleic acids.” *Nature* 171, no. 4356 (1953): 737–738. https://doi.org/10.1038/171737a0.',
    )
    expect(marked(chicago, { source: 'journal', title: 'Alone', journal: 'Mind' })).toBe(
      '“Alone.” *Mind*.',
    )
    expect(marked(chicago, { source: 'journal', title: 'Alone', issue: '2', date: '1990' })).toBe(
      '“Alone.” No. 2 (1990).',
    )
    expect(marked(chicago, { source: 'journal', title: 'Alone' })).toBe('“Alone.”')
  })

  it('cites a web page by its date, or by the day it was read', () => {
    expect(marked(chicago, PAGE)).toBe(
      'World Health Organization. “Physical activity.” WHO. June 26, 2024. https://www.who.int/physical-activity.',
    )
    expect(marked(chicago, { ...PAGE, date: '' })).toBe(
      'World Health Organization. “Physical activity.” WHO. Accessed December 8, 2026. https://www.who.int/physical-activity.',
    )
    expect(marked(chicago, { ...PAGE, date: '2024-06', url: '', site: '' })).toBe(
      'World Health Organization. “Physical activity.” June 2024.',
    )
    expect(marked(chicago, { ...PAGE, date: '2024', url: '', site: '' })).toBe(
      'World Health Organization. “Physical activity.” 2024.',
    )
    expect(marked(chicago, { ...PAGE, date: '', accessed: '', url: '', site: '' })).toBe(
      'World Health Organization. “Physical activity.”',
    )
  })
})

describe('citation', () => {
  it('gives the text, and HTML with the italics', () => {
    const result = citation(apa, { ...defaults, ...BOOK, title: 'Tom & Jerry <3' })
    expect(result.text).toBe('Austen, J. (2003). Tom & Jerry <3. Penguin Classics.')
    expect(result.html).toBe('Austen, J. (2003). <i>Tom &amp; Jerry &lt;3</i>. Penguin Classics.')
    expect(result.runs).toHaveLength(3)
  })

  it('reads DOIs in every form, and leaves other addresses alone', () => {
    for (const doi of [
      '10.1000/182',
      'doi:10.1000/182',
      'https://doi.org/10.1000/182',
      'http://dx.doi.org/10.1000/182',
    ]) {
      expect(citation(apa, { ...defaults, ...BOOK, url: doi }).text).toMatch(
        / https:\/\/doi\.org\/10\.1000\/182$/,
      )
    }
    expect(citation(apa, { ...defaults, ...BOOK, url: 'example.com/x' }).text).toMatch(
      / example\.com\/x$/,
    )
  })

  it('shows each source only its own fields', () => {
    const shown = (source) =>
      CITATION_FIELDS.filter((field) => !field.show || field.show({ source })).map(
        (field) => field.id,
      )
    expect(shown('book')).toEqual([
      'source',
      'authors',
      'title',
      'publisher',
      'edition',
      'date',
      'url',
    ])
    expect(shown('journal')).toContain('volume')
    expect(shown('website')).toEqual([
      'source',
      'authors',
      'title',
      'site',
      'date',
      'url',
      'accessed',
    ])
  })
})
