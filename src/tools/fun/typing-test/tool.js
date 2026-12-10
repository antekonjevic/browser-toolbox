// A typing test: random common words, a fixed time, and the score at the end.

// Common English words, short enough that speed is not a matter of spelling.
const WORDS = (
  'about after again air all also always and animal another answer any around ask away back ' +
  'because been before began below between big book both boy but came can change city close ' +
  'come could country day did different does done door down each early earth eat end enough ' +
  'even every eye face family far father feet few find first food form found four friend from ' +
  'game gave get girl give good great group grow had hand hard has have head hear help her here ' +
  'high him his home house how idea into just keep kind know land large last later learn leave ' +
  'left let letter life light like line list little live long look made make man many may mean ' +
  'men might more most mother move much must name near need never new next night not now number ' +
  'off often old once one only open other our out over own page paper part people picture place ' +
  'plant play point put question read right river run said same saw say school sea second see ' +
  'sentence set she should show side small some song soon sound spell start state still stop ' +
  'story study such take talk tell than that the their them then there these they thing think ' +
  'this those thought three through time together too took tree try turn two under until use ' +
  'very walk want was watch water way went were what when where which while white who why will ' +
  'with word work world would write year young your'
).split(' ')

export const DURATION_FIELD = {
  id: 'duration',
  type: 'segmented',
  label: 'Length of the test',
  data: [
    { value: '15', label: '15 s' },
    { value: '30', label: '30 s' },
    { value: '60', label: '60 s' },
  ],
  default: '30',
}

// More than anyone types in a minute.
export const WORD_COUNT = 300
// How many words are shown at a time.
export const PAGE = 30

/** `count` random words, never the same one twice in a row. */
export function drawWords(count, random) {
  const words = []
  while (words.length < count) {
    const word = WORDS[random.int(WORDS.length)]
    if (word !== words.at(-1)) words.push(word)
  }
  return words
}

/**
 * What a text field holds, cut into the words that are finished (a space
 * came after them) and the one still being typed.
 */
export function splitTyped(text) {
  const parts = text.split(/\s+/)
  return { finished: parts.slice(0, -1).filter(Boolean), pending: parts.at(-1) }
}

/** How many characters of `typed` are the ones `target` has in the same place. */
const matching = (target, typed) => Array.from(typed).filter((char, i) => char === target[i]).length

/**
 * The result of a test. `finished` are the words typed, in order, and
 * `pending` what was typed of the next one when the time ran out.
 *
 * Words per minute counts five characters as a word and only words without a
 * mistake, each with the space after it; an unfinished word counts as far as
 * it is right. `raw` counts everything typed. Accuracy is the share of typed
 * characters that were the right ones.
 */
export function scoreTest(targets, finished, pending, seconds) {
  let typed = pending.length
  let right = matching(targets[finished.length] ?? '', pending)
  let credit = right === pending.length ? pending.length : 0
  let correct = 0
  finished.forEach((word, i) => {
    typed += word.length
    right += matching(targets[i], word)
    if (word === targets[i]) {
      correct += 1
      credit += word.length + 1
    }
  })
  const minutes = seconds / 60
  return {
    wpm: Math.round(credit / 5 / minutes),
    raw: Math.round((typed + finished.length) / 5 / minutes),
    accuracy: typed === 0 ? 100 : Math.round((right / typed) * 100),
    correct,
    wrong: finished.length - correct,
  }
}

/** How each word of a page looks: typed right or wrong, being typed, or still to come. */
export function wordStates(targets, finished, pending) {
  return targets.map((target, i) => {
    if (i < finished.length) return finished[i] === target ? 'right' : 'wrong'
    if (i > finished.length) return 'ahead'
    return target.startsWith(pending) ? 'current' : 'slip'
  })
}
