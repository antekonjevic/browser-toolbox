export const inputLabel = 'Long text'
export const outputLabel = 'Posts'

export const options = [
  {
    id: 'limit',
    type: 'number',
    label: 'Characters per post',
    default: 280,
    min: 20,
    max: 10000,
    step: 1,
  },
  {
    id: 'numbering',
    type: 'select',
    label: 'Numbering',
    data: [
      { value: 'end', label: '1/5 at the end' },
      { value: 'start', label: '1/5 at the start' },
      { value: 'none', label: 'None' },
    ],
    default: 'end',
  },
]

/** What separates the posts in the output. */
export const SEPARATOR = '\n\n---\n\n'

const SENTENCE_END = /[.!?…]["'”’)\]]*$/

/**
 * The text as posts of at most `room` characters. A post ends at the end of
 * a sentence or paragraph when that fills at least half of it, otherwise
 * between words; only a word longer than a post is cut. Length is counted as
 * most networks count it, with an emoji as two characters.
 */
export function splitPosts(text, room) {
  const posts = []
  let current = ''
  // Where the last sentence or paragraph of the current post ends.
  let sentenceEnd = 0
  const add = (gap, word) => {
    if (current === '') {
      while (word.length > room) {
        // Not between the two halves of an emoji.
        const cut = /[\ud800-\udbff]/.test(word[room - 1]) ? room - 1 : room
        posts.push(word.slice(0, cut))
        word = word.slice(cut)
      }
      current = word
    } else if (current.length + gap.length + word.length <= room) {
      if (gap.includes('\n')) sentenceEnd = current.length
      current += gap + word
    } else {
      const rest = sentenceEnd > room / 2 ? current.slice(sentenceEnd).trimStart() : ''
      posts.push(rest === '' ? current : current.slice(0, sentenceEnd))
      current = ''
      sentenceEnd = 0
      if (rest !== '') add('', rest)
      return add(gap, word)
    }
    if (SENTENCE_END.test(word)) sentenceEnd = current.length
  }
  for (const [, space, word] of text.trim().matchAll(/(\s*)(\S+)/g)) {
    const breaks = space.split('\n').length - 1
    add(breaks === 0 ? ' ' : breaks === 1 ? '\n' : '\n\n', word)
  }
  if (current !== '') posts.push(current)
  return posts
}

export function run(input, { limit, numbering }) {
  const text = input.replace(/\r\n?/g, '\n')
  if (numbering === 'none') return splitPosts(text, limit).join(SEPARATOR)
  // The numbers take room, and how much depends on how many posts there are.
  let digits = 1
  let posts
  for (;;) {
    posts = splitPosts(text, limit - (2 * digits + 2))
    if (String(posts.length).length <= digits) break
    digits++
  }
  if (posts.length < 2) return posts.join('')
  return posts
    .map((post, i) => {
      const number = `${i + 1}/${posts.length}`
      return numbering === 'start' ? `${number} ${post}` : `${post} ${number}`
    })
    .join(SEPARATOR)
}

export const examples = [
  {
    input:
      'Shipping a side project taught me three things. First, nobody reads the landing page, so say what it does in one line. Second, a boring stack is a feature: you will be the one fixing it at night.\n\nThird, launch before it feels ready. The feedback you get in a week is worth more than a month of polish. That is the whole thread, thanks for reading!',
    options: { limit: 140 },
    output:
      'Shipping a side project taught me three things. First, nobody reads the landing page, so say what it does in one line. 1/3\n\n---\n\nSecond, a boring stack is a feature: you will be the one fixing it at night.\n\nThird, launch before it feels ready. 2/3\n\n---\n\nThe feedback you get in a week is worth more than a month of polish. That is the whole thread, thanks for reading! 3/3',
  },
  {
    input: 'One short post fits as it is.',
    output: 'One short post fits as it is.',
  },
  {
    input:
      'A list:\n- one\n- two\n\nAnd a very long word: Pneumonoultramicroscopicsilicovolcanoconiosis 👍🏽👍🏽👍🏽👍🏽👍🏽👍🏽👍🏽',
    options: { limit: 21, numbering: 'none' },
    output:
      'A list:\n- one\n\n---\n\n- two\n\nAnd a very\n\n---\n\nlong word:\n\n---\n\nPneumonoultramicrosco\n\n---\n\npicsilicovolcanoconio\n\n---\n\nsis\n\n---\n\n👍🏽👍🏽👍🏽👍🏽👍🏽\n\n---\n\n👍🏽👍🏽',
  },
  {
    input: 'Alpha beta gamma. Delta epsilon zeta eta theta. Iota kappa lambda mu.',
    options: { limit: 30, numbering: 'start' },
    output:
      '1/4 Alpha beta gamma.\n\n---\n\n2/4 Delta epsilon zeta eta\n\n---\n\n3/4 theta. Iota kappa lambda\n\n---\n\n4/4 mu.',
  },
]
