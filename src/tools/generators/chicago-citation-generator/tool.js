import { CITATION_FIELDS, chicago, citation } from '#lib/text/citations.js'

export const outputLabel = 'Chicago citation'

export const fields = CITATION_FIELDS

export const build = (values) => citation(chicago, values)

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
        { text: 'Austen, Jane. ' },
        { text: 'Pride and Prejudice', italic: true },
        { text: '. Penguin Classics, 2003.' },
      ],
      text: 'Austen, Jane. Pride and Prejudice. Penguin Classics, 2003.',
      html: 'Austen, Jane. <i>Pride and Prejudice</i>. Penguin Classics, 2003.',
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
        {
          text: 'Watson, James D., and Francis H. C. Crick. “Molecular structure of nucleic acids.” ',
        },
        { text: 'Nature', italic: true },
        { text: ' 171, no. 4356 (1953): 737–738. https://doi.org/10.1038/171737a0.' },
      ],
      text: 'Watson, James D., and Francis H. C. Crick. “Molecular structure of nucleic acids.” Nature 171, no. 4356 (1953): 737–738. https://doi.org/10.1038/171737a0.',
      html: 'Watson, James D., and Francis H. C. Crick. “Molecular structure of nucleic acids.” <i>Nature</i> 171, no. 4356 (1953): 737–738. https://doi.org/10.1038/171737a0.',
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
        {
          text: 'World Health Organization. “Physical activity.” WHO. June 26, 2024. https://www.who.int/physical-activity.',
        },
      ],
      text: 'World Health Organization. “Physical activity.” WHO. June 26, 2024. https://www.who.int/physical-activity.',
      html: 'World Health Organization. “Physical activity.” WHO. June 26, 2024. https://www.who.int/physical-activity.',
    },
  },
]

export const invalid = [
  { values: { title: 'x', date: 'last year' } },
  { values: { source: 'website', title: 'x', accessed: '2026-02-30' } },
]
