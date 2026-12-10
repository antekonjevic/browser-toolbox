import { describe, expect, it } from 'vitest'
import {
  compareVersions,
  firstDifference,
  matchRange,
  parseRange,
  parseVersion,
  rangeText,
  versionText,
} from './semver.js'

const v = parseVersion
const order = (a, b) => compareVersions(v(a), v(b))
const means = (range, options) => rangeText(parseRange(range, options))
const match = (version, range, options) =>
  matchRange(v(version), parseRange(range, options), options)

describe('parseVersion', () => {
  it('reads the three numbers, the pre-release and the build metadata', () => {
    expect(v('1.4.2')).toEqual({
      major: '1',
      minor: '4',
      patch: '2',
      prerelease: [],
      build: [],
      text: '1.4.2',
    })
    expect(v(' v2.0.0-rc.1+build.5 ')).toMatchObject({
      major: '2',
      prerelease: ['rc', '1'],
      build: ['build', '5'],
      text: '2.0.0-rc.1+build.5',
    })
    expect(v('1.0.0+001').build).toEqual(['001'])
    expect(v('1.0.0-x-y.0').prerelease).toEqual(['x-y', '0'])
    expect(v('99999999999999999999.0.0').major).toBe('99999999999999999999')
    expect(versionText({ major: '1', minor: '2', patch: '3' })).toBe('1.2.3')
  })

  it('says what is wrong with anything else', () => {
    const wrong = {
      '': /Type a version/,
      abc: /three numbers where|not a whole number|one number/,
      '-1.2.3': /should start with three numbers/,
      1: /has one number where a version has three/,
      1.2: /has 2 numbers/,
      '1.2.3.4': /has 4 numbers/,
      '1.x.3': /“x” in “1.x.3” is not a whole number/,
      '01.2.3': /“01” in “01.2.3” has a zero in front/,
      '1.2.3-': /empty part in its pre-release/,
      '1.2.3-a..b': /empty part in its pre-release/,
      '1.2.3-a_b':
        /“a_b” in the pre-release of “1.2.3-a_b” may only have letters, digits and hyphens/,
      '1.2.3-01': /“01” in the pre-release .* zero in front/,
      '1.2.3+': /empty part in its build metadata/,
      '1.2.3+a+b': /“a\+b” in the build metadata/,
    }
    for (const [text, message] of Object.entries(wrong)) {
      expect(() => v(text), text).toThrow(message)
    }
  })
})

describe('compareVersions', () => {
  it('compares the numbers as numbers, the major one first', () => {
    expect(order('1.2.3', '1.10.0')).toBe(-1)
    expect(order('2.0.0', '1.99.99')).toBe(1)
    expect(order('1.2.3', '1.2.4')).toBe(-1)
    expect(order('1.2.3', '1.2.3')).toBe(0)
    expect(order('10000000000000000000001.0.0', '10000000000000000000000.0.0')).toBe(1)
  })

  it('puts the versions of the standard in its order', () => {
    const listed = [
      '1.0.0-alpha',
      '1.0.0-alpha.1',
      '1.0.0-alpha.beta',
      '1.0.0-beta',
      '1.0.0-beta.2',
      '1.0.0-beta.11',
      '1.0.0-rc.1',
      '1.0.0',
    ]
    for (let i = 1; i < listed.length; i++) {
      expect(order(listed[i - 1], listed[i]), listed[i]).toBe(-1)
      expect(order(listed[i], listed[i - 1]), listed[i]).toBe(1)
    }
  })

  it('leaves build metadata out of the order', () => {
    expect(order('1.0.0+a', '1.0.0+b')).toBe(0)
    expect(order('1.0.0-rc.1+a', '1.0.0-rc.1')).toBe(0)
  })

  it('names the part that decides', () => {
    const differs = (a, b) => firstDifference(v(a), v(b))
    expect(differs('1.2.3', '2.0.0')).toEqual({ part: 'major', order: -1 })
    expect(differs('1.3.0', '1.2.9')).toEqual({ part: 'minor', order: 1 })
    expect(differs('1.2.3', '1.2.4')).toEqual({ part: 'patch', order: -1 })
    expect(differs('1.0.0-rc.1', '1.0.0')).toEqual({
      part: 'prerelease',
      order: -1,
      index: 'missing',
    })
    expect(differs('1.0.0', '1.0.0-rc.1')).toEqual({
      part: 'prerelease',
      order: 1,
      index: 'missing',
    })
    expect(differs('1.0.0-beta.2', '1.0.0-beta.11')).toEqual({
      part: 'prerelease',
      order: -1,
      index: 1,
    })
    expect(differs('1.0.0-1', '1.0.0-alpha')).toEqual({ part: 'prerelease', order: -1, index: 0 })
    expect(differs('1.0.0-alpha', '1.0.0-1')).toEqual({ part: 'prerelease', order: 1, index: 0 })
    expect(differs('1.0.0-b', '1.0.0-a')).toEqual({ part: 'prerelease', order: 1, index: 0 })
    expect(differs('1.0.0-a.b', '1.0.0-a')).toEqual({
      part: 'prerelease',
      order: 1,
      index: 'length',
    })
    expect(differs('1.0.0-a', '1.0.0-a')).toEqual({ part: null, order: 0 })
    expect(differs('1.0.0', '1.0.0+x')).toEqual({ part: null, order: 0 })
  })
})

describe('parseRange', () => {
  it('writes out carets', () => {
    expect(means('^1.2.3')).toBe('>=1.2.3 <2.0.0-0')
    expect(means('^0.2.3')).toBe('>=0.2.3 <0.3.0-0')
    expect(means('^0.0.3')).toBe('>=0.0.3 <0.0.4-0')
    expect(means('^1.2.3-beta.2')).toBe('>=1.2.3-beta.2 <2.0.0-0')
    expect(means('^1.2.x')).toBe('>=1.2.0 <2.0.0-0')
    expect(means('^0.0.x')).toBe('>=0.0.0 <0.1.0-0')
    expect(means('^0.0')).toBe('>=0.0.0 <0.1.0-0')
    expect(means('^1.x')).toBe('>=1.0.0 <2.0.0-0')
    expect(means('^0.x')).toBe('>=0.0.0 <1.0.0-0')
    expect(means('^*')).toBe('*')
  })

  it('writes out tildes', () => {
    expect(means('~1.2.3')).toBe('>=1.2.3 <1.3.0-0')
    expect(means('~1.2')).toBe('>=1.2.0 <1.3.0-0')
    expect(means('~1')).toBe('>=1.0.0 <2.0.0-0')
    expect(means('~>0.2.3')).toBe('>=0.2.3 <0.3.0-0')
    expect(means('~1.2.3-beta.2')).toBe('>=1.2.3-beta.2 <1.3.0-0')
    expect(means('~x')).toBe('*')
  })

  it('writes out versions with parts left open', () => {
    expect(means('1.x')).toBe('>=1.0.0 <2.0.0-0')
    expect(means('1.2.*')).toBe('>=1.2.0 <1.3.0-0')
    expect(means('1')).toBe('>=1.0.0 <2.0.0-0')
    expect(means('=1.2')).toBe('>=1.2.0 <1.3.0-0')
    expect(means('1.x.3')).toBe('>=1.0.0 <2.0.0-0')
    expect(means('*')).toBe('*')
    expect(means('')).toBe('*')
    expect(means('1.2.3')).toBe('1.2.3')
    expect(means('=v1.2.3+build')).toBe('1.2.3')
  })

  it('writes out comparisons with a part of a version', () => {
    expect(means('>1')).toBe('>=2.0.0')
    expect(means('>1.2')).toBe('>=1.3.0')
    expect(means('>=1')).toBe('>=1.0.0')
    expect(means('<1')).toBe('<1.0.0-0')
    expect(means('<1.2')).toBe('<1.2.0-0')
    expect(means('<=1')).toBe('<2.0.0-0')
    expect(means('<=1.2')).toBe('<1.3.0-0')
    expect(means('>= 1.2.3 < 2')).toBe('>=1.2.3 <2.0.0-0')
    expect(means('>1.2.3 <=1.4.0-rc.1')).toBe('>1.2.3 <=1.4.0-rc.1')
    expect(means('>*')).toBe('<0.0.0-0')
    expect(means('<x')).toBe('<0.0.0-0')
    expect(means('>=*')).toBe('*')
  })

  it('writes out hyphen ranges', () => {
    expect(means('1.2.3 - 2.3.4')).toBe('>=1.2.3 <=2.3.4')
    expect(means('1.2 - 2.3.4')).toBe('>=1.2.0 <=2.3.4')
    expect(means('1.2.3 - 2.3')).toBe('>=1.2.3 <2.4.0-0')
    expect(means('1.2.3 - 2')).toBe('>=1.2.3 <3.0.0-0')
    expect(means('* - 2.0.0')).toBe('<=2.0.0')
    expect(means('1.0.0 - *')).toBe('>=1.0.0')
    expect(means('1.0.0-a - 2.0.0-b')).toBe('>=1.0.0-a <=2.0.0-b')
  })

  it('keeps the parts around || apart, unless one of them takes everything', () => {
    expect(means('^1.2.3 || ~2.1 ||>=4')).toBe('>=1.2.3 <2.0.0-0 || >=2.1.0 <2.2.0-0 || >=4.0.0')
    expect(means('^1 || *')).toBe('*')
    expect(means('1.2.3 ||')).toBe('*')
  })

  it('starts open ends at the first pre-release when pre-releases are let in', () => {
    const open = { includePrerelease: true }
    expect(means('^1.2', open)).toBe('>=1.2.0-0 <2.0.0-0')
    expect(means('^1.2.3', open)).toBe('>=1.2.3 <2.0.0-0')
    expect(means('~1', open)).toBe('>=1.0.0-0 <2.0.0-0')
    expect(means('~1.2.3', open)).toBe('>=1.2.3 <1.3.0-0')
    expect(means('1.x', open)).toBe('>=1.0.0-0 <2.0.0-0')
    expect(means('>1', open)).toBe('>=2.0.0-0')
    expect(means('>=1.2', open)).toBe('>=1.2.0-0')
    expect(means('1.2.3 - 2.3.4', open)).toBe('>=1.2.3-0 <2.3.5-0')
    expect(means('1.2.3-a - 2.3.4-b', open)).toBe('>=1.2.3-a <=2.3.4-b')
    expect(means('1.2 - 2', open)).toBe('>=1.2.0-0 <3.0.0-0')
    expect(means('>=0.0.0-0', open)).toBe('*')
    expect(means('>=0.0.0-0')).toBe('>=0.0.0-0')
    expect(means('^0', open)).toBe('<1.0.0-0')
  })

  it('refuses what is no range', () => {
    expect(() => parseRange('latest')).toThrow(
      '“latest” in the range “latest” is not a version or a part of one.',
    )
    expect(() => parseRange('^1.2.3.4')).toThrow(/not a version or a part of one/)
    expect(() => parseRange('>=01.2')).toThrow(/“01” in the range “>=01.2” has a zero in front/)
    expect(() => parseRange('1.2.3-a..b')).toThrow(/empty part/)
    expect(() => parseRange('1 - two')).toThrow(/“two”/)
  })
})

describe('matchRange', () => {
  it('says whether a version is in a range', () => {
    expect(match('1.4.2', '^1.2.3')).toBe('yes')
    expect(match('2.0.0', '^1.2.3')).toBe('no')
    expect(match('1.2.2', '^1.2.3')).toBe('no')
    expect(match('0.2.9', '^0.2.3')).toBe('yes')
    expect(match('0.3.0', '^0.2.3')).toBe('no')
    expect(match('1.2.3', '1.2.3')).toBe('yes')
    expect(match('1.2.4', '1.2.3')).toBe('no')
    expect(match('1.2.4', '>1.2.3 <=1.2.4')).toBe('yes')
    expect(match('1.2.3', '>1.2.3 <=1.2.4')).toBe('no')
    expect(match('3.1.0', '^1 || ^3')).toBe('yes')
    expect(match('2.1.0', '^1 || ^3')).toBe('no')
    expect(match('9.9.9', '*')).toBe('yes')
    expect(match('9.9.9', '<*')).toBe('no')
  })

  it('lets a pre-release in only where the range names one of the same version', () => {
    expect(match('1.3.0-beta.1', '^1.2.3')).toBe('prerelease')
    expect(match('1.2.3-beta.5', '^1.2.3-beta.2')).toBe('yes')
    expect(match('1.2.3-alpha', '^1.2.3-beta.2')).toBe('no')
    expect(match('1.2.4-beta.5', '^1.2.3-beta.2')).toBe('prerelease')
    expect(match('1.0.0-rc.1', '*')).toBe('prerelease')
    expect(match('2.0.0-rc.1', '^1.2.3')).toBe('no')
    expect(match('1.3.0-beta.1', '^2 || ^1.2.3')).toBe('prerelease')
    expect(match('3.0.0-beta.1', '^2 || ^1.2.3 || 3.0.0-beta.1')).toBe('yes')
  })

  it('lets every pre-release in when asked to', () => {
    const open = { includePrerelease: true }
    expect(match('1.3.0-beta.1', '^1.2.3', open)).toBe('yes')
    expect(match('1.0.0-rc.1', '*', open)).toBe('yes')
    expect(match('2.0.0-rc.1', '^1.2.3', open)).toBe('no')
    expect(match('1.0.0-rc.1', '1.x', open)).toBe('yes')
  })
})
