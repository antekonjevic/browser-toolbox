// The licence notices of everything the site is built from, for the
// licenses.txt that the post-build step writes: the bundles themselves carry
// none, because comments are removed from them.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

/** The folder and package.json of an installed package, looked for the way Node does, or null. */
export function installedPackage(name, from) {
  for (let dir = from; ; dir = path.dirname(dir)) {
    const folder = path.join(dir, 'node_modules', name)
    const file = path.join(folder, 'package.json')
    if (existsSync(file)) return { dir: folder, pkg: JSON.parse(readFileSync(file, 'utf8')) }
    if (dir === path.dirname(dir)) return null
  }
}

/** The texts of the licence files in a package's folder, in the order of their names. */
export function licenceFiles(dir) {
  return readdirSync(dir)
    .filter((file) => /^(licen[cs]e|copying|notice)/i.test(file))
    .sort()
    .map((file) => readFileSync(path.join(dir, file), 'utf8').trim())
}

/**
 * Every package the named ones need to run, themselves included, as
 * [{ dir, pkg }] sorted by name and version. `find(name, from)` looks a
 * package up from a folder (see `installedPackage`).
 */
export function collectPackages(names, start, find = installedPackage) {
  const found = new Map()
  const visit = (name, from) => {
    const at = find(name, from)
    if (!at) throw new Error(`The package ${name} is not installed.`)
    if (found.has(at.dir)) return
    found.set(at.dir, at)
    for (const needed of Object.keys(at.pkg.dependencies ?? {})) visit(needed, at.dir)
  }
  for (const name of names) visit(name, start)
  const label = ({ pkg }) => `${pkg.name}@${pkg.version}`
  return [...found.values()].sort((a, b) => label(a).localeCompare(label(b), 'en'))
}

const RULE = '-'.repeat(72)

/**
 * One package's part of the file: its name, version and licence, then the
 * licence texts it ships. A package without a licence file is listed with the
 * licence it names; one that names none stops the build.
 */
export function packageNotice({ pkg, texts }) {
  if (texts.length === 0 && !pkg.license) {
    throw new Error(`The package ${pkg.name} has no licence file and names no licence.`)
  }
  const licence = typeof pkg.license === 'string' ? pkg.license : 'see below'
  const source = typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url
  return [
    `${pkg.name} ${pkg.version}`,
    `License: ${licence}`,
    ...(source ? [`Source: ${source}`] : []),
    '',
    ...(texts.length > 0
      ? [texts.join(`\n\n${'- '.repeat(18).trim()}\n\n`)]
      : ['The package ships no licence text of its own.']),
  ].join('\n')
}

/**
 * The whole file: the site's own licence, the notices of the data sets it
 * includes (kept by hand in THIRD-PARTY.md), then every package.
 */
export function licensesText({ name, own, thirdParty, packages }) {
  return [
    `${name}: licenses`,
    '',
    `${name} is built from the work of others. This file holds the license of ${name} itself, the notices of the data it includes, and the license of every package in its code.`,
    '',
    RULE,
    `${name}`,
    '',
    own.trim(),
    '',
    RULE,
    thirdParty.trim(),
    ...packages.flatMap((one) => ['', RULE, packageNotice(one)]),
    '',
  ].join('\n')
}
