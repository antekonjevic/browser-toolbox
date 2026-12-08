// Serves dist/client the way GitHub Pages does, for local previews and the
// Playwright tests:
//   /tool/        -> /tool/index.html
//   /tool         -> 301 redirect to /tool/ (when that folder exists)
//   /page         -> /page.html (when that file exists)
//   anything else -> 404 status with 404.html, if there is one
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
}

async function kind(file) {
  try {
    const info = await stat(file)
    return info.isDirectory() ? 'dir' : 'file'
  } catch {
    return null
  }
}

/** Decides how a request path is answered: which file, which status, or a redirect. */
export async function resolve(siteDir, urlPath) {
  const pathname = decodeURIComponent(urlPath)
  const file = path.join(siteDir, pathname)
  if (file !== siteDir && !file.startsWith(siteDir + path.sep)) return { status: 404 }

  if (pathname.endsWith('/')) {
    const index = path.join(file, 'index.html')
    if ((await kind(index)) === 'file') return { status: 200, file: index }
  } else {
    const found = await kind(file)
    if (found === 'file') return { status: 200, file }
    if (found === 'dir') return { status: 301, location: `${pathname}/` }
    if ((await kind(`${file}.html`)) === 'file') return { status: 200, file: `${file}.html` }
  }

  const notFound = path.join(siteDir, '404.html')
  return (await kind(notFound)) === 'file' ? { status: 404, file: notFound } : { status: 404 }
}

export function createServer(siteDir) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const result = await resolve(siteDir, url.pathname)
    if (result.location) {
      res.writeHead(result.status, { Location: result.location + url.search })
      res.end()
    } else if (result.file) {
      const type = TYPES[path.extname(result.file)] ?? 'application/octet-stream'
      res.writeHead(result.status, { 'Content-Type': type })
      createReadStream(result.file).pipe(res)
    } else {
      res.writeHead(result.status, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Not found')
    }
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/client')
  const port = Number(process.env.PORT ?? 4173)
  createServer(siteDir).listen(port, () =>
    console.log(`Serving dist/client at http://localhost:${port}/`),
  )
}
