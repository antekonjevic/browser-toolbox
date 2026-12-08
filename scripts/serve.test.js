import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { resolve } from './serve.js'

let site

beforeAll(async () => {
  site = await mkdtemp(path.join(tmpdir(), 'toolbox-serve-'))
  await mkdir(path.join(site, 'tool'))
  await writeFile(path.join(site, 'index.html'), 'home')
  await writeFile(path.join(site, 'tool/index.html'), 'tool')
  await writeFile(path.join(site, 'page.html'), 'page')
})

afterAll(() => rm(site, { recursive: true, force: true }))

describe('resolve (GitHub Pages behaviour)', () => {
  it('serves index.html for a folder address with a trailing slash', async () => {
    expect(await resolve(site, '/tool/')).toEqual({
      status: 200,
      file: path.join(site, 'tool/index.html'),
    })
  })

  it('redirects a folder address without the slash', async () => {
    expect(await resolve(site, '/tool')).toEqual({ status: 301, location: '/tool/' })
  })

  it('serves name.html for an address without an extension', async () => {
    expect(await resolve(site, '/page')).toEqual({
      status: 200,
      file: path.join(site, 'page.html'),
    })
  })

  it('answers 404 when nothing matches and there is no 404.html', async () => {
    expect(await resolve(site, '/missing/')).toEqual({ status: 404 })
  })

  it('serves 404.html with a 404 status once it exists', async () => {
    await writeFile(path.join(site, '404.html'), 'not found')
    expect(await resolve(site, '/missing')).toEqual({
      status: 404,
      file: path.join(site, '404.html'),
    })
  })

  it('never serves files outside the site folder', async () => {
    expect((await resolve(site, '/../../etc/passwd')).file ?? '').not.toContain('passwd')
  })
})
