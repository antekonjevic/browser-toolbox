import { CITATION_FIELDS, apa, citation } from '#lib/text/citations.js'

export const outputLabel = 'APA citation'

export const fields = CITATION_FIELDS

export const build = (values) => citation(apa, values)

export const examples = [
  {
    values: {
      source: 'book',
      authors: 'Jane Austen',
      title: 'Pride and Prejudice',
      publisher: 'Penguin Classics',
      date: '2003',
    },
    output: {
      runs: [
        { text: 'Austen, J. (2003). ' },
        { text: 'Pride and Prejudice', italic: true },
        { text: '. Penguin Classics.' },
      ],
      text: 'Austen, J. (2003). Pride and Prejudice. Penguin Classics.',
      html: 'Austen, J. (2003). <i>Pride and Prejudice</i>. Penguin Classics.',
    },
  },
  {
    values: {
      source: 'journal',
      authors: 'Watson, James D.\nFrancis H. C. Crick',
      title: 'Molecular structure of nucleic acids',
      journal: 'Nature',
      volume: '171',
      issue: '4356',
      pages: '737-738',
      date: '1953',
      url: '10.1038/171737a0',
    },
    output: {
      runs: [
        { text: 'Watson, J. D., & Crick, F. H. C. (1953). Molecular structure of nucleic acids. ' },
        { text: 'Nature, 171', italic: true },
        { text: '(4356), 737–738. https://doi.org/10.1038/171737a0' },
      ],
      text: 'Watson, J. D., & Crick, F. H. C. (1953). Molecular structure of nucleic acids. Nature, 171(4356), 737–738. https://doi.org/10.1038/171737a0',
      html: 'Watson, J. D., &amp; Crick, F. H. C. (1953). Molecular structure of nucleic acids. <i>Nature, 171</i>(4356), 737–738. https://doi.org/10.1038/171737a0',
    },
  },
  {
    values: {
      source: 'website',
      authors: '"World Health Organization"',
      title: 'Physical activity',
      site: 'WHO',
      date: '2024-06-26',
      url: 'https://www.who.int/physical-activity',
      accessed: '2026-12-08',
    },
    output: {
      runs: [
        { text: 'World Health Organization. (2024, June 26). ' },
        { text: 'Physical activity', italic: true },
        { text: '. WHO. https://www.who.int/physical-activity' },
      ],
      text: 'World Health Organization. (2024, June 26). Physical activity. WHO. https://www.who.int/physical-activity',
      html: 'World Health Organization. (2024, June 26). <i>Physical activity</i>. WHO. https://www.who.int/physical-activity',
    },
  },
]

export const invalid = [
  { values: { title: 'x', date: 'last year' } },
  { values: { source: 'website', title: 'x', accessed: '2026-02-30' } },
]
