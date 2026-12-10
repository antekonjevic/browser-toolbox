// Runs after `react-router build`. Checks the size limits, then finishes the
// static site in dist/client, which is the folder deployed to GitHub Pages.
// The order matters: the service worker's file list is computed last, from
// the final files.
import { readFileSync } from 'node:fs'
import { readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { LAUNCHED, OFFLINE_MB, SITE_NAME, SITE_URL } from '#site/config.js'
import { addPolicy } from './csp.js'
import { collectPackages, licenceFiles, licensesText } from './licenses.js'
import {
  cacheVersion,
  precacheFiles,
  robotsTxt,
  serviceWorkerSource,
  sitemapXml,
} from './site-files.js'
import { LIMITS, TOOL_SIZE_EXCEPTIONS, checkSizes, measure } from './sizes.js'
import { sitePaths, toolFolders } from './tool-folders.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const site = path.join(root, 'dist/client')

async function siteFiles() {
  const entries = await readdir(site, { withFileTypes: true, recursive: true })
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(site, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'),
    )
}

// 0. Size limits, from Vite's manifest. Over a limit, the build fails.
const manifest = JSON.parse(await readFile(path.join(site, '.vite/manifest.json'), 'utf8'))
const tools = await Promise.all(
  toolFolders().map(async (tool) => ({
    ...tool,
    kind: (await import(`../src/tools/${tool.folder}/meta.js`)).default.kind,
  })),
)
const sizes = measure(
  manifest,
  tools,
  (file) => gzipSync(readFileSync(path.join(site, file))).length,
)
const largest = [...sizes.tools].sort((a, b) => b.bytes - a.bytes)[0]
const sizeProblems = checkSizes(sizes)
if (sizeProblems.length > 0) {
  throw new Error(`Size limits exceeded:\n${sizeProblems.join('\n')}`)
}

// 1. Build-only leftovers: the server build (used for prerendering) and Vite's manifest.
await rm(path.join(root, 'dist/server'), { recursive: true, force: true })
await rm(path.join(site, '.vite'), { recursive: true, force: true })

// 2. The prerendered /404/ page becomes 404.html, which GitHub Pages serves for unknown addresses.
await rename(path.join(site, '404/index.html'), path.join(site, '404.html'))
await rm(path.join(site, '404'), { recursive: true })

// 3. The Content Security Policy on every page.
const pages = (await siteFiles()).filter((file) => file.endsWith('.html'))
for (const page of pages) {
  const file = path.join(site, page)
  await writeFile(file, addPolicy(await readFile(file, 'utf8')))
}

// 4. robots.txt always; sitemap.xml only after launch.
await writeFile(path.join(site, 'robots.txt'), robotsTxt({ launched: LAUNCHED, siteUrl: SITE_URL }))
if (LAUNCHED) {
  await writeFile(
    path.join(site, 'sitemap.xml'),
    sitemapXml({ siteUrl: SITE_URL, paths: sitePaths() }),
  )
}

// 5. The licence notices of everything in the bundles, which carry none themselves.
const { dependencies } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
const packages = collectPackages(Object.keys(dependencies), root)
await writeFile(
  path.join(site, 'licenses.txt'),
  licensesText({
    name: SITE_NAME,
    own: await readFile(path.join(root, 'LICENSE'), 'utf8'),
    thirdParty: await readFile(path.join(root, 'THIRD-PARTY.md'), 'utf8'),
    packages: packages.map(({ dir, pkg }) => ({ pkg, texts: licenceFiles(dir) })),
  }),
)

// 6. The service worker, with the final list of files to store.
const stored = precacheFiles(await siteFiles())
const contents = new Map()
for (const file of stored) contents.set(file, await readFile(path.join(site, file)))
const template = await readFile(path.join(here, 'sw-template.js'), 'utf8')
await writeFile(
  path.join(site, 'sw.js'),
  serviceWorkerSource(template, {
    version: cacheVersion(contents),
    files: stored.map((file) => [file, contents.get(file).length]),
  }),
)

// The page names the size before anything is downloaded, so it is written in
// the settings and checked here.
const storedBytes = [...contents.values()].reduce((sum, content) => sum + content.length, 0)
const storedMb = Math.round(storedBytes / 1024 / 1024)
if (storedMb !== OFFLINE_MB) {
  throw new Error(
    `The offline store is about ${storedMb} MB; OFFLINE_MB in src/site/config.js says ${OFFLINE_MB}. Change it there.`,
  )
}
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`
console.log(
  [
    `postbuild: shared code ${kb(sizes.shared)} gzipped (limit ${LIMITS.sharedKb} KB)`,
    largest &&
      `postbuild: largest tool ${largest.slug}, ${kb(largest.bytes)} gzipped (limit ${TOOL_SIZE_EXCEPTIONS[largest.slug] ?? LIMITS.toolKb} KB)`,
    `postbuild: ${pages.length} pages with Content-Security-Policy`,
    `postbuild: licenses.txt holds the notices of ${packages.length} packages`,
    `postbuild: robots.txt written, sitemap.xml ${LAUNCHED ? 'written' : 'skipped (not launched)'}`,
    `postbuild: service worker stores ${stored.length} files, ${(storedBytes / 1024).toFixed(0)} KB`,
  ]
    .filter(Boolean)
    .join('\n'),
)
