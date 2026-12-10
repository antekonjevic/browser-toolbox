import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  collectPackages,
  installedPackage,
  licenceFiles,
  licensesText,
  packageNotice,
} from './licenses.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// A made-up node_modules: a needs b and c, b needs its own copy of c.
const INSTALLED = {
  '/site/node_modules/a': { name: 'a', version: '1.0.0', dependencies: { b: '^2', c: '^1' } },
  '/site/node_modules/b': { name: 'b', version: '2.0.0', dependencies: { c: '^3' } },
  '/site/node_modules/b/node_modules/c': { name: 'c', version: '3.0.0' },
  '/site/node_modules/c': { name: 'c', version: '1.5.0', dependencies: { a: '^1' } },
  '/site/node_modules/unused': { name: 'unused', version: '9.0.0' },
}
const find = (name, from) => {
  for (const dir of [`${from}/node_modules/${name}`, `/site/node_modules/${name}`]) {
    if (INSTALLED[dir]) return { dir, pkg: INSTALLED[dir] }
  }
  return null
}

describe('collectPackages', () => {
  it('follows the dependencies, each copy once, and sorts by name and version', () => {
    const labels = collectPackages(['a'], '/site', find).map(
      ({ pkg }) => `${pkg.name}@${pkg.version}`,
    )
    expect(labels).toEqual(['a@1.0.0', 'b@2.0.0', 'c@1.5.0', 'c@3.0.0'])
  })

  it('stops at a package that is not installed', () => {
    expect(() => collectPackages(['missing'], '/site', find)).toThrow(
      'The package missing is not installed.',
    )
  })

  it('finds the real packages of this project, with their licence texts', () => {
    const packages = collectPackages(['react', 'htmlparser2'], root)
    const names = packages.map(({ pkg }) => pkg.name)
    expect(names).toContain('react')
    expect(names).toContain('domhandler')
    const react = packages.find(({ pkg }) => pkg.name === 'react')
    expect(licenceFiles(react.dir).join('\n')).toMatch(/MIT License/)
    expect(installedPackage('no-such-package-here', root)).toBeNull()
  })
})

describe('packageNotice', () => {
  it('names the package, its licence and its source, then gives its texts', () => {
    const notice = packageNotice({
      pkg: { name: 'a', version: '1.0.0', license: 'MIT', repository: { url: 'git+https://x/a' } },
      texts: ['MIT text', 'Second text'],
    })
    expect(notice).toBe(
      'a 1.0.0\nLicense: MIT\nSource: git+https://x/a\n\nMIT text\n\n- - - - - - - - - - - - - - - - - -\n\nSecond text',
    )
  })

  it('lists a package without a licence file by the licence it names', () => {
    expect(
      packageNotice({
        pkg: { name: 'b', version: '2.0.0', license: 'ISC', repository: 'x/b' },
        texts: [],
      }),
    ).toBe('b 2.0.0\nLicense: ISC\nSource: x/b\n\nThe package ships no licence text of its own.')
  })

  it('points to the text where the licence is not given as one name', () => {
    expect(packageNotice({ pkg: { name: 'c', version: '1.0.0' }, texts: ['Own terms'] })).toBe(
      'c 1.0.0\nLicense: see below\n\nOwn terms',
    )
  })

  it('stops the build at a package with neither', () => {
    expect(() => packageNotice({ pkg: { name: 'd', version: '1.0.0' }, texts: [] })).toThrow(
      'The package d has no licence file and names no licence.',
    )
  })
})

describe('licensesText', () => {
  it('puts the own licence first, then the data sets, then every package', () => {
    const text = licensesText({
      name: 'Toolbox',
      own: 'MIT License\n\nCopyright (c) the author\n',
      thirdParty: '# Third-party data\n\nA word list.\n',
      packages: [
        { pkg: { name: 'a', version: '1.0.0', license: 'MIT' }, texts: ['Text of a'] },
        { pkg: { name: 'b', version: '2.0.0', license: 'ISC' }, texts: ['Text of b'] },
      ],
    })
    const order = [
      'Toolbox: licenses',
      'Copyright (c) the author',
      'A word list.',
      'a 1.0.0',
      'Text of a',
      'b 2.0.0',
      'Text of b',
    ]
    const places = order.map((part) => text.indexOf(part))
    expect(places.every((place) => place >= 0)).toBe(true)
    expect([...places].sort((x, y) => x - y)).toEqual(places)
    expect(text.endsWith('Text of b\n')).toBe(true)
  })
})
