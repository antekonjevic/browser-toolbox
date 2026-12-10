// Semantic versions (semver.org 2.0.0): reading them, ordering them, and
// testing them against a range written the way npm writes ranges.
// Numbers are kept as their digits, so that a version of any size compares right.
import { ToolError } from '#toolkit/tool-error.js'

const NUMBER = /^(0|[1-9]\d*)$/
const IDENTIFIER = /^[0-9A-Za-z-]+$/

/** Compares two whole numbers given as digits without leading zeros. */
const compareDigits = (a, b) => Math.sign(a.length - b.length) || (a < b ? -1 : a > b ? 1 : 0)
const plusOne = (digits) => String(BigInt(digits) + 1n)

function readIdentifiers(text, kind, written) {
  return text.split('.').map((identifier) => {
    if (identifier === '') {
      throw new ToolError(
        `“${written}” has an empty part in its ${kind}: two dots in a row, or a dot at an end.`,
      )
    }
    if (!IDENTIFIER.test(identifier)) {
      throw new ToolError(
        `“${identifier}” in the ${kind} of “${written}” may only have letters, digits and hyphens.`,
      )
    }
    if (kind === 'pre-release' && /^\d+$/.test(identifier) && !NUMBER.test(identifier)) {
      throw new ToolError(
        `“${identifier}” in the pre-release of “${written}” is a number with a zero in front, which is not allowed.`,
      )
    }
    return identifier
  })
}

/**
 * Reads a version: { major, minor, patch } as digits, `prerelease` and
 * `build` as lists of identifiers, and `text`, the version written out. A v
 * in front (v1.2.3) is common and accepted, though not part of the standard.
 */
export function parseVersion(input) {
  const written = input.trim()
  const match = /^[vV]?([^+-]*)(?:-([^+]*))?(?:\+(.*))?$/.exec(written)
  const numbers = match[1].split('.')
  if (written === '' || match[1] === '') {
    throw new ToolError(
      written === ''
        ? 'Type a version, such as 1.4.2.'
        : `“${written}” is not a version: it should start with three numbers, such as 1.4.2.`,
    )
  }
  if (numbers.length !== 3) {
    throw new ToolError(
      `“${written}” has ${numbers.length === 1 ? 'one number' : `${numbers.length} numbers`} where a version has three: major.minor.patch, such as 1.4.2.`,
    )
  }
  for (const number of numbers) {
    if (!/^\d+$/.test(number)) {
      throw new ToolError(
        `“${number}” in “${written}” is not a whole number. The three parts of a version are numbers; anything else goes after a hyphen (1.4.2-beta).`,
      )
    }
    if (!NUMBER.test(number)) {
      throw new ToolError(`“${number}” in “${written}” has a zero in front, which is not allowed.`)
    }
  }
  const [major, minor, patch] = numbers
  const prerelease = match[2] === undefined ? [] : readIdentifiers(match[2], 'pre-release', written)
  const build = match[3] === undefined ? [] : readIdentifiers(match[3], 'build metadata', written)
  return {
    major,
    minor,
    patch,
    prerelease,
    build,
    text: versionText({ major, minor, patch, prerelease, build }),
  }
}

/** A version written out, with its build metadata when it has any. */
export function versionText({ major, minor, patch, prerelease = [], build = [] }) {
  const pre = prerelease.length > 0 ? `-${prerelease.join('.')}` : ''
  const meta = build.length > 0 ? `+${build.join('.')}` : ''
  return `${major}.${minor}.${patch}${pre}${meta}`
}

/** Compares two pre-release identifiers: numbers by size and below words, words by their characters. */
function compareIdentifiers(a, b) {
  const [aNumber, bNumber] = [/^\d+$/.test(a), /^\d+$/.test(b)]
  if (aNumber && bNumber) return compareDigits(a, b)
  if (aNumber !== bNumber) return aNumber ? -1 : 1
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * Where two versions first differ, in the order that decides which is higher:
 * { part, order }. `part` is 'major', 'minor', 'patch', 'prerelease' or null
 * (they rank equally); `order` is -1, 0 or 1 as the first is lower, equal or
 * higher. For pre-releases `index` is the identifier that decides, or
 * 'missing' when one version has none, or 'length' when one has more.
 */
export function firstDifference(a, b) {
  for (const part of ['major', 'minor', 'patch']) {
    const order = compareDigits(a[part], b[part])
    if (order !== 0) return { part, order }
  }
  const [pa, pb] = [a.prerelease, b.prerelease]
  // A version without a pre-release is the finished one, and ranks above.
  if (pa.length === 0 || pb.length === 0) {
    const order = Math.sign(pb.length - pa.length)
    return order === 0 ? { part: null, order } : { part: 'prerelease', order, index: 'missing' }
  }
  for (let index = 0; index < Math.min(pa.length, pb.length); index++) {
    const order = compareIdentifiers(pa[index], pb[index])
    if (order !== 0) return { part: 'prerelease', order, index }
  }
  const order = Math.sign(pa.length - pb.length)
  return order === 0 ? { part: null, order } : { part: 'prerelease', order, index: 'length' }
}

/** -1, 0 or 1 as the first version ranks below, with or above the second. Build metadata does not count. */
export const compareVersions = (a, b) => firstDifference(a, b).order

// One part of a range: an operator, then a version of which the end may be left out or be x or *.
const PARTIAL =
  /^[vV=\s]*(\d+|[xX*])(?:\.(\d+|[xX*])(?:\.(\d+|[xX*])(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?)?)?$/
const isX = (part) => part === undefined || /^[xX*]$/.test(part)

function readPartial(text, range) {
  const match = PARTIAL.exec(text)
  if (!match) {
    throw new ToolError(`“${text}” in the range “${range}” is not a version or a part of one.`)
  }
  const [, major, minor, patch, pre] = match
  for (const number of [major, minor, patch]) {
    if (!isX(number) && !NUMBER.test(number)) {
      throw new ToolError(
        `“${number}” in the range “${range}” has a zero in front, which is not allowed.`,
      )
    }
  }
  // After an x, what follows does not count: 1.x.3 is 1.x
  const known = isX(major) ? 0 : isX(minor) ? 1 : isX(patch) ? 2 : 3
  return {
    known,
    major: known > 0 ? major : '0',
    minor: known > 1 ? minor : '0',
    patch: known > 2 ? patch : '0',
    prerelease: known > 2 && pre ? readIdentifiers(pre, 'pre-release', range) : [],
  }
}

const at = (major, minor, patch, prerelease = []) => ({
  major,
  minor,
  patch,
  prerelease,
  build: [],
})
const FIRST = ['0']
/** The comparator that the first pre-release of a version stands for: below it is everything before the version. */
const below = (major, minor, patch) => ({ op: '<', version: at(major, minor, patch, FIRST) })
const from = (version, pre) => ({
  op: '>=',
  version: at(version.major, version.minor, version.patch, pre ? FIRST : version.prerelease),
})
const NOTHING = [below('0', '0', '0')]

/** The first version after a partial one: after 1 comes 2.0.0, after 1.2 comes 1.3.0. */
const next = ({ known, major, minor }) =>
  known === 1 ? [plusOne(major), '0', '0'] : [major, plusOne(minor), '0']

/** One simple part of a range (^1.2, ~1, >=2, 1.x) as plain comparators. */
function comparators(text, range, includePrerelease) {
  const [, operator = '', rest] = /^(\^|~>?|>=|<=|>|<|=)?(.*)$/.exec(text)
  const partial = readPartial(rest, range)
  const { known, major, minor, patch } = partial
  // A lower end that was not written out in full starts at the first pre-release when those are let in.
  const open = includePrerelease && known < 3
  if (known === 0) return operator === '>' || operator === '<' ? NOTHING : []
  if (operator === '^') {
    let end
    if (major !== '0' || known === 1) end = below(plusOne(major), '0', '0')
    else if (minor !== '0' || known === 2) end = below(major, plusOne(minor), '0')
    else end = below(major, minor, plusOne(patch))
    return [from(partial, open), end]
  }
  if (operator.startsWith('~')) {
    return [
      from(partial, open),
      known === 1 ? below(...next(partial)) : below(major, plusOne(minor), '0'),
    ]
  }
  if (known === 3) {
    return [{ op: operator || '=', version: at(major, minor, patch, partial.prerelease) }]
  }
  // A partial version: 1.2 is from 1.2.0 to below 1.3.0, >1 is from 2.0.0, <=1.2 is below 1.3.0.
  if (operator === '' || operator === '=') return [from(partial, open), below(...next(partial))]
  if (operator === '>') return [{ op: '>=', version: at(...next(partial), open ? FIRST : []) }]
  if (operator === '<=') return [below(...next(partial))]
  if (operator === '<') return [below(major, minor, patch)]
  return [from(partial, open)]
}

/** "1.2.3 - 2.3" as plain comparators: from the first to the second, with a partial end counted in full. */
function hyphenRange(low, high, range, includePrerelease) {
  const [first, last] = [readPartial(low, range), readPartial(high, range)]
  const out = []
  if (first.known > 0) out.push(from(first, includePrerelease && first.prerelease.length === 0))
  if (last.known === 3) {
    out.push(
      includePrerelease && last.prerelease.length === 0
        ? below(last.major, last.minor, plusOne(last.patch))
        : { op: '<=', version: at(last.major, last.minor, last.patch, last.prerelease) },
    )
  } else if (last.known > 0) {
    out.push(below(...next(last)))
  }
  return out
}

/**
 * Reads a range the way npm does into a list of sets of comparators,
 * [[{ op, version }]]: a version matches the range when it matches every
 * comparator of one set. An empty set matches every version. `op` is one of
 * =, <, <=, > and >=.
 */
export function parseRange(input, { includePrerelease = false } = {}) {
  const range = input.trim()
  const sets = range.split('||').map((part) => {
    const text = part.trim()
    const hyphen = /^(\S+)\s+-\s+(\S+)$/.exec(text)
    if (hyphen) return hyphenRange(hyphen[1], hyphen[2], range, includePrerelease)
    // An operator may stand apart from its version: ">= 1.2" is ">=1.2".
    const simple = text.replace(/(\^|~>?|>=|<=|>|<|=)\s+/g, '$1').split(/\s+/)
    const set = simple
      .filter((one) => one !== '')
      .flatMap((one) => comparators(one, range, includePrerelease))
    // With pre-releases let in, "from 0.0.0-0 on" is every version, as an empty set is.
    return set.filter(
      ({ op, version }) =>
        !(op === '>=' && versionText(version) === '0.0.0-0' && includePrerelease),
    )
  })
  // As in npm, a range with one part that takes every version is that part alone.
  return sets.some((set) => set.length === 0) ? [[]] : sets
}

const TESTS = {
  '=': (order) => order === 0,
  '<': (order) => order < 0,
  '<=': (order) => order <= 0,
  '>': (order) => order > 0,
  '>=': (order) => order >= 0,
}

const sameTuple = (a, b) => a.major === b.major && a.minor === b.minor && a.patch === b.patch

/**
 * Whether a version matches one set of comparators: 'yes', 'no', or
 * 'prerelease' when its numbers fit but it is a pre-release that the set does
 * not ask for. A pre-release matches only a set that names a pre-release of
 * the same major.minor.patch, unless `includePrerelease` lets all of them in.
 */
function matchSet(version, set, includePrerelease) {
  if (!set.every(({ op, version: bound }) => TESTS[op](compareVersions(version, bound))))
    return 'no'
  if (version.prerelease.length === 0 || includePrerelease) return 'yes'
  const asked = set.some(
    ({ version: bound }) => bound.prerelease.length > 0 && sameTuple(bound, version),
  )
  return asked ? 'yes' : 'prerelease'
}

/** How a version stands to a range read by parseRange: 'yes', 'no' or 'prerelease' (see matchSet). */
export function matchRange(version, sets, { includePrerelease = false } = {}) {
  const results = sets.map((set) => matchSet(version, set, includePrerelease))
  if (results.includes('yes')) return 'yes'
  return results.includes('prerelease') ? 'prerelease' : 'no'
}

/** A range read by parseRange, written as plain comparators: ">=1.2.3 <2.0.0-0 || >=3.0.0". */
export const rangeText = (sets) =>
  sets
    .map((set) =>
      set.length === 0
        ? '*'
        : set.map(({ op, version }) => `${op === '=' ? '' : op}${versionText(version)}`).join(' '),
    )
    .join(' || ')
