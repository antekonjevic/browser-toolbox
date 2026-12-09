import { loremParagraph, loremSentence, loremWords } from '#lib/text/lorem.js'

export const outputLabel = 'Text'

export const options = [
  {
    id: 'unit',
    type: 'segmented',
    label: 'Generate',
    data: [
      { value: 'paragraphs', label: 'Paragraphs' },
      { value: 'sentences', label: 'Sentences' },
      { value: 'words', label: 'Words' },
    ],
    default: 'paragraphs',
  },
  { id: 'count', type: 'number', label: 'How many', default: 3, min: 1, max: 200, integer: true },
  { id: 'classic', type: 'switch', label: 'Start with “Lorem ipsum”', default: true },
]

export function generate({ unit, count, classic }, random) {
  if (unit === 'words') return loremWords(random, count, classic).join(' ')
  const make = unit === 'sentences' ? loremSentence : loremParagraph
  const parts = Array.from({ length: count }, (_, i) => make(random, classic && i === 0))
  return parts.join(unit === 'sentences' ? ' ' : '\n\n')
}

export const examples = [
  {
    options: { unit: 'paragraphs', count: 2 },
    seed: 1,
    output:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit sit nisi cumque anim adipiscing. Minus amet ducimus necessitatibus, aute praesentium adipiscing doloribus commodo tempore vero libero. Aliquip asperiores irure dolores dolorum cum, ducimus cillum obcaecati mollit maxime tenetur. Ut exercitation pariatur, obcaecati hic amet dolor repudiandae proident reprehenderit exercitation. Minim reprehenderit voluptates praesentium, adipiscing obcaecati omnis atque laboris quo facere sit. Eligendi velit libero sint mollitia voluptas placeat ullamco proident non. Culpa voluptates possimus, ullamco cupiditate ea corrupti commodo aliqua officiis nisi amet cillum earum.\n\nOdio excepturi saepe, aute accusamus accusamus sunt animi nisi iusto ducimus. Fuga sed voluptates distinctio ea exercitation voluptatibus voluptatibus anim mollit esse alias eligendi. Labore at elit voluptates incididunt cumque atque saepe.',
    pattern: /^Lorem ipsum dolor sit amet, [^\n]+\.\n\n[A-Z][^\n]+\.$/,
  },
  {
    options: { unit: 'sentences', count: 2, classic: false },
    seed: 1,
    output:
      'Exercitation sit nisi cumque anim adipiscing consequat. Amet ducimus necessitatibus aute praesentium adipiscing.',
    pattern: /^[A-Z][a-z, ]+\. [A-Z][a-z, ]+\.$/,
  },
  {
    options: { unit: 'words', count: 5 },
    seed: 1,
    output: 'lorem ipsum dolor sit amet',
    pattern: /^lorem ipsum dolor sit amet$/,
  },
]
