// Versions tested against a range written the way npm writes ranges.
import { splitLines } from '#lib/text/lines.js'
import {
  compareVersions,
  matchRange,
  parseRange,
  parseVersion,
  rangeText,
} from '#lib/versions/semver.js'

export const fields = [
  {
    id: 'range',
    type: 'text',
    label: 'Range',
    description: 'Such as ^1.2.3, ~2.1, 1.x, >=1.0 <3 or 1.2.3 - 2.0.0 || ^3',
    default: '',
    required: true,
  },
  {
    id: 'versions',
    type: 'textarea',
    label: 'Versions, one on each line',
    default: '',
    required: true,
    rows: 6,
  },
  {
    id: 'includePrerelease',
    type: 'switch',
    label: 'Let pre-releases in everywhere',
    default: false,
  },
]

export const outputs = [
  { id: 'matching', label: 'In the range' },
  { id: 'highest', label: 'Highest version in the range' },
  { id: 'means', label: 'The range written out', wide: true },
]

export const outputLabel = 'Each version'

const PRERELEASE =
  'a pre-release is let in only where the range names a pre-release of the same version'

export function build({ range, versions, includePrerelease }) {
  const sets = parseRange(range, { includePrerelease })
  const lines = splitLines(versions)
  const tested = lines.flatMap((line, i) => {
    if (line.trim() === '') return []
    try {
      const version = parseVersion(line)
      return [{ version, match: matchRange(version, sets, { includePrerelease }) }]
    } catch (error) {
      if (lines.length > 1) error.message = `Line ${i + 1}: ${error.message}`
      throw error
    }
  })
  const inside = tested.filter(({ match }) => match === 'yes').map(({ version }) => version)
  const highest = inside.reduce(
    (best, version) => (best && compareVersions(best, version) >= 0 ? best : version),
    null,
  )
  const written = rangeText(sets)
  return {
    matching: `${inside.length} of ${tested.length}`,
    highest: highest?.text ?? 'None',
    means: written === '*' ? '* (every version)' : written,
    text: tested
      .map(({ version, match }) => {
        if (match === 'yes') return `✓ ${version.text} is in the range`
        return `✗ ${version.text} is not in the range${match === 'prerelease' ? `: ${PRERELEASE}` : ''}`
      })
      .join('\n'),
  }
}

const VERSIONS = '1.2.2\n1.2.3\n1.4.0\n1.9.9-beta.1\n2.0.0'

export const examples = [
  {
    values: { range: '^1.2.3', versions: VERSIONS },
    output: {
      matching: '2 of 5',
      highest: '1.4.0',
      means: '>=1.2.3 <2.0.0-0',
      text: '✗ 1.2.2 is not in the range\n✓ 1.2.3 is in the range\n✓ 1.4.0 is in the range\n✗ 1.9.9-beta.1 is not in the range: a pre-release is let in only where the range names a pre-release of the same version\n✗ 2.0.0 is not in the range',
    },
  },
  {
    values: { range: '~1.2.3', versions: VERSIONS },
    output: {
      matching: '1 of 5',
      highest: '1.2.3',
      means: '>=1.2.3 <1.3.0-0',
      text: '✗ 1.2.2 is not in the range\n✓ 1.2.3 is in the range\n✗ 1.4.0 is not in the range\n✗ 1.9.9-beta.1 is not in the range\n✗ 2.0.0 is not in the range',
    },
  },
  {
    values: { range: '^1.2.3', versions: VERSIONS, includePrerelease: true },
    output: {
      matching: '3 of 5',
      highest: '1.9.9-beta.1',
      means: '>=1.2.3 <2.0.0-0',
      text: '✗ 1.2.2 is not in the range\n✓ 1.2.3 is in the range\n✓ 1.4.0 is in the range\n✓ 1.9.9-beta.1 is in the range\n✗ 2.0.0 is not in the range',
    },
  },
  {
    values: { range: '>=1.2.3 <1.9 || 2.x', versions: 'v1.2.3\n\n1.9.0\n2.5.1+build.3' },
    output: {
      matching: '2 of 3',
      highest: '2.5.1+build.3',
      means: '>=1.2.3 <1.9.0-0 || >=2.0.0 <3.0.0-0',
      text: '✓ 1.2.3 is in the range\n✗ 1.9.0 is not in the range\n✓ 2.5.1+build.3 is in the range',
    },
  },
  {
    values: { range: '^0.2.3', versions: '0.2.2\n0.2.9\n0.3.0' },
    output: {
      matching: '1 of 3',
      highest: '0.2.9',
      means: '>=0.2.3 <0.3.0-0',
      text: '✗ 0.2.2 is not in the range\n✓ 0.2.9 is in the range\n✗ 0.3.0 is not in the range',
    },
  },
  {
    values: { range: '1.2.3 - 2', versions: '1.2.3\n2.9.0\n3.0.0' },
    output: {
      matching: '2 of 3',
      highest: '2.9.0',
      means: '>=1.2.3 <3.0.0-0',
      text: '✓ 1.2.3 is in the range\n✓ 2.9.0 is in the range\n✗ 3.0.0 is not in the range',
    },
  },
  {
    values: { range: '*', versions: '0.0.1\n1.0.0-rc.1' },
    output: {
      matching: '1 of 2',
      highest: '0.0.1',
      means: '* (every version)',
      text: '✓ 0.0.1 is in the range\n✗ 1.0.0-rc.1 is not in the range: a pre-release is let in only where the range names a pre-release of the same version',
    },
  },
  {
    values: { range: '^2.0.0-beta.2', versions: '2.0.0-beta.1\n2.0.0-beta.3\n2.1.0-beta.1\n2.1.0' },
    output: {
      matching: '2 of 4',
      highest: '2.1.0',
      means: '>=2.0.0-beta.2 <3.0.0-0',
      text: '✗ 2.0.0-beta.1 is not in the range\n✓ 2.0.0-beta.3 is in the range\n✗ 2.1.0-beta.1 is not in the range: a pre-release is let in only where the range names a pre-release of the same version\n✓ 2.1.0 is in the range',
    },
  },
  {
    values: { range: '^1', versions: '1.5.0\n1.2.0\n1.9.0' },
    output: {
      matching: '3 of 3',
      highest: '1.9.0',
      means: '>=1.0.0 <2.0.0-0',
      text: '✓ 1.5.0 is in the range\n✓ 1.2.0 is in the range\n✓ 1.9.0 is in the range',
    },
  },
  {
    values: { range: '<1', versions: '1.0.0' },
    output: {
      matching: '0 of 1',
      highest: 'None',
      means: '<1.0.0-0',
      text: '✗ 1.0.0 is not in the range',
    },
  },
]

export const invalid = [
  { values: { range: 'latest', versions: '1.0.0' } },
  { values: { range: '^1', versions: '1.0.0\n1.0' } },
  { values: { range: '^1', versions: 'one' } },
]
