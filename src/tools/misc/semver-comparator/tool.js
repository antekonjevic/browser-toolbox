// Two semantic versions compared, with the reason one ranks above the other.
import { firstDifference, parseVersion } from '#lib/versions/semver.js'

export const fields = [
  { id: 'first', type: 'text', label: 'First version', default: '', required: true },
  { id: 'second', type: 'text', label: 'Second version', default: '', required: true },
]

export const outputs = [
  { id: 'order', label: 'In order' },
  { id: 'higher', label: 'Higher version' },
  { id: 'differs', label: 'Decided by' },
  { id: 'verdict', label: 'Why', wide: true },
]

export const outputLabel = 'The parts of both'

const PARTS = {
  major: 'Major version',
  minor: 'Minor version',
  patch: 'Patch version',
  prerelease: 'Pre-release',
}

const isNumber = (identifier) => /^\d+$/.test(identifier)

/** Why the higher of two versions is the higher one, in a sentence. */
function reason(higher, lower, { part, index }) {
  if (part !== 'prerelease') {
    const [more, less] = [higher[part], lower[part]]
    // Read as text, 10 would come before 9.
    const note = more < less ? ' The parts are compared as numbers, not as text.' : ''
    return `${higher.text} is higher: its ${part} version, ${more}, is greater than ${less}.${note}`
  }
  if (index === 'missing') {
    return `${higher.text} is higher: it is the finished version, and ${lower.text} is a pre-release, which comes before it.`
  }
  if (index === 'length') {
    return `${higher.text} is higher: its pre-release has more parts, and the parts both have are the same.`
  }
  const [more, less] = [higher.prerelease[index], lower.prerelease[index]]
  const start = `${higher.text} is higher: the parts of the pre-release are compared one by one, and`
  if (isNumber(more) && isNumber(less)) return `${start} ${more} is greater than ${less}.`
  if (isNumber(less)) return `${start} a word (${more}) ranks above a number (${less}).`
  return `${start} “${more}” comes after “${less}” in the order of the characters.`
}

function table(a, b) {
  const rows = [
    ['', 'First', 'Second'],
    ['Major', a.major, b.major],
    ['Minor', a.minor, b.minor],
    ['Patch', a.patch, b.patch],
    ['Pre-release', a.prerelease.join('.') || 'none', b.prerelease.join('.') || 'none'],
    ['Build metadata', a.build.join('.') || 'none', b.build.join('.') || 'none'],
  ]
  const width = Math.max(...rows.map((row) => row[1].length))
  return rows
    .map(([name, first, second]) =>
      `${name.padEnd(16)}${first.padEnd(width + 2)}${second}`.trimEnd(),
    )
    .join('\n')
}

export function build({ first, second }) {
  const [a, b] = [parseVersion(first), parseVersion(second)]
  const difference = firstDifference(a, b)
  const { part, order } = difference
  const text = table(a, b)
  if (order === 0) {
    return {
      order: `${a.text} = ${b.text}`,
      higher: 'Neither',
      differs: 'Nothing',
      verdict:
        a.text === b.text
          ? 'The two versions are the same.'
          : 'The two rank equally: they differ only in the build metadata after the +, which does not count when versions are put in order.',
      text,
    }
  }
  const [higher, lower] = order > 0 ? [a, b] : [b, a]
  return {
    order: `${a.text} ${order > 0 ? '>' : '<'} ${b.text}`,
    higher: higher.text,
    differs: PARTS[part],
    verdict: reason(higher, lower, difference),
    text,
  }
}

export const examples = [
  {
    values: { first: '1.9.0', second: '1.10.0' },
    output: {
      order: '1.9.0 < 1.10.0',
      higher: '1.10.0',
      differs: 'Minor version',
      verdict:
        '1.10.0 is higher: its minor version, 10, is greater than 9. The parts are compared as numbers, not as text.',
      text: '                First  Second\nMajor           1      1\nMinor           9      10\nPatch           0      0\nPre-release     none   none\nBuild metadata  none   none',
    },
  },
  {
    values: { first: '2.0.0', second: '2.0.0-rc.1' },
    output: {
      order: '2.0.0 > 2.0.0-rc.1',
      higher: '2.0.0',
      differs: 'Pre-release',
      verdict:
        '2.0.0 is higher: it is the finished version, and 2.0.0-rc.1 is a pre-release, which comes before it.',
      text: '                First  Second\nMajor           2      2\nMinor           0      0\nPatch           0      0\nPre-release     none   rc.1\nBuild metadata  none   none',
    },
  },
  {
    values: { first: '1.0.0-beta.2', second: '1.0.0-beta.11' },
    output: {
      order: '1.0.0-beta.2 < 1.0.0-beta.11',
      higher: '1.0.0-beta.11',
      differs: 'Pre-release',
      verdict:
        '1.0.0-beta.11 is higher: the parts of the pre-release are compared one by one, and 11 is greater than 2.',
      text: '                First   Second\nMajor           1       1\nMinor           0       0\nPatch           0       0\nPre-release     beta.2  beta.11\nBuild metadata  none    none',
    },
  },
  {
    values: { first: '1.0.0-alpha', second: '1.0.0-1' },
    output: {
      order: '1.0.0-alpha > 1.0.0-1',
      higher: '1.0.0-alpha',
      differs: 'Pre-release',
      verdict:
        '1.0.0-alpha is higher: the parts of the pre-release are compared one by one, and a word (alpha) ranks above a number (1).',
      text: '                First  Second\nMajor           1      1\nMinor           0      0\nPatch           0      0\nPre-release     alpha  1\nBuild metadata  none   none',
    },
  },
  {
    values: { first: '1.0.0-alpha.beta', second: '1.0.0-alpha.1.x' },
    output: {
      order: '1.0.0-alpha.beta > 1.0.0-alpha.1.x',
      higher: '1.0.0-alpha.beta',
      differs: 'Pre-release',
      verdict:
        '1.0.0-alpha.beta is higher: the parts of the pre-release are compared one by one, and a word (beta) ranks above a number (1).',
      text: '                First       Second\nMajor           1           1\nMinor           0           0\nPatch           0           0\nPre-release     alpha.beta  alpha.1.x\nBuild metadata  none        none',
    },
  },
  {
    values: { first: '1.0.0-rc.1', second: '1.0.0-beta' },
    output: {
      order: '1.0.0-rc.1 > 1.0.0-beta',
      higher: '1.0.0-rc.1',
      differs: 'Pre-release',
      verdict:
        '1.0.0-rc.1 is higher: the parts of the pre-release are compared one by one, and “rc” comes after “beta” in the order of the characters.',
      text: '                First  Second\nMajor           1      1\nMinor           0      0\nPatch           0      0\nPre-release     rc.1   beta\nBuild metadata  none   none',
    },
  },
  {
    values: { first: '1.0.0-alpha.1', second: '1.0.0-alpha' },
    output: {
      order: '1.0.0-alpha.1 > 1.0.0-alpha',
      higher: '1.0.0-alpha.1',
      differs: 'Pre-release',
      verdict:
        '1.0.0-alpha.1 is higher: its pre-release has more parts, and the parts both have are the same.',
      text: '                First    Second\nMajor           1        1\nMinor           0        0\nPatch           0        0\nPre-release     alpha.1  alpha\nBuild metadata  none     none',
    },
  },
  {
    values: { first: 'v3.1.4+build.7', second: '3.1.4' },
    output: {
      order: '3.1.4+build.7 = 3.1.4',
      higher: 'Neither',
      differs: 'Nothing',
      verdict:
        'The two rank equally: they differ only in the build metadata after the +, which does not count when versions are put in order.',
      text: '                First    Second\nMajor           3        3\nMinor           1        1\nPatch           4        4\nPre-release     none     none\nBuild metadata  build.7  none',
    },
  },
  {
    values: { first: '2.4.0', second: 'v2.4.0' },
    output: {
      order: '2.4.0 = 2.4.0',
      higher: 'Neither',
      differs: 'Nothing',
      verdict: 'The two versions are the same.',
      text: '                First  Second\nMajor           2      2\nMinor           4      4\nPatch           0      0\nPre-release     none   none\nBuild metadata  none   none',
    },
  },
  {
    values: { first: '3.0.0', second: '2.19.5' },
    output: {
      order: '3.0.0 > 2.19.5',
      higher: '3.0.0',
      differs: 'Major version',
      verdict: '3.0.0 is higher: its major version, 3, is greater than 2.',
      text: '                First  Second\nMajor           3      2\nMinor           0      19\nPatch           0      5\nPre-release     none   none\nBuild metadata  none   none',
    },
  },
  {
    values: { first: '1.2.3', second: '1.2.10' },
    output: {
      order: '1.2.3 < 1.2.10',
      higher: '1.2.10',
      differs: 'Patch version',
      verdict:
        '1.2.10 is higher: its patch version, 10, is greater than 3. The parts are compared as numbers, not as text.',
      text: '                First  Second\nMajor           1      1\nMinor           2      2\nPatch           3      10\nPre-release     none   none\nBuild metadata  none   none',
    },
  },
]

export const invalid = [
  { values: { first: '1.2', second: '1.2.3' } },
  { values: { first: '1.2.3', second: 'latest' } },
]
