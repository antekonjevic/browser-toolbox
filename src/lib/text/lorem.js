// Lorem ipsum filler text: words from the classic passage in random order,
// shaped into sentences and paragraphs.

const WORDS =
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum at vero eos accusamus iusto odio dignissimos ducimus blanditiis praesentium voluptatum deleniti atque corrupti quos dolores quas molestias excepturi obcaecati cupiditate provident similique mollitia animi dolorum fuga harum quidem rerum facilis expedita distinctio nam libero tempore cum soluta nobis eligendi optio cumque nihil impedit quo minus quod maxime placeat facere possimus omnis voluptas assumenda repellendus temporibus autem quibusdam officiis debitis aut necessitatibus saepe eveniet voluptates repudiandae recusandae itaque earum hic tenetur sapiente delectus reiciendis voluptatibus maiores alias perferendis doloribus asperiores repellat'.split(
    ' ',
  )

// How every Lorem ipsum has started since the 1500s.
const OPENING = 'lorem ipsum dolor sit amet consectetur adipiscing elit'.split(' ')

const between = (random, min, max) => min + random.int(max - min + 1)
const capital = (text) => text[0].toUpperCase() + text.slice(1)

/** `count` words; the first ones are the classic opening when asked for. */
export function loremWords(random, count, classic = false) {
  return Array.from({ length: count }, (_, i) =>
    classic && i < OPENING.length ? OPENING[i] : WORDS[random.int(WORDS.length)],
  )
}

/** A sentence of 6 to 14 words, sometimes with a comma in it. */
export function loremSentence(random, classic = false) {
  const words = loremWords(random, between(random, 6, 14), classic)
  if (classic) words[4] += ','
  else if (words.length > 8 && random.int(2) === 0) words[between(random, 2, 5)] += ','
  return `${capital(words.join(' '))}.`
}

/** A paragraph of 3 to 7 sentences. */
export function loremParagraph(random, classic = false) {
  return Array.from({ length: between(random, 3, 7) }, (_, i) =>
    loremSentence(random, classic && i === 0),
  ).join(' ')
}
