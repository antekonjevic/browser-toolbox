// Renders public/og-image.png, the shared link-preview image (1200 × 630).
// Run by hand after changing the design: node scripts/make-og-image.js
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { SITE_DESCRIPTION, SITE_NAME } from '../src/config.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const icon = await readFile(path.join(root, 'public/favicon.svg'), 'utf8')

const html = `<!DOCTYPE html>
<html><head><style>
  body { margin: 0; width: 1200px; height: 630px; display: flex; align-items: center;
    background: #0b3d2e; color: #fff;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .card { padding: 0 96px; display: flex; gap: 56px; align-items: center; }
  .icon svg { width: 200px; height: 200px; display: block; }
  h1 { font-size: 96px; margin: 0 0 20px; letter-spacing: -0.02em; }
  p { font-size: 38px; line-height: 1.3; margin: 0; max-width: 680px; color: #c3fae8; }
</style></head>
<body><div class="card"><div class="icon">${icon}</div>
<div><h1>${SITE_NAME}</h1><p>${SITE_DESCRIPTION}</p></div></div></body></html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html)
await page.screenshot({ path: path.join(root, 'public/og-image.png') })
await browser.close()
console.log('Wrote public/og-image.png')
