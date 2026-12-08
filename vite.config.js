import { reactRouter } from '@react-router/dev/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  // The site is served from the root of its own domain.
  base: '/',
  // The manifest tells scripts/postbuild.js which files each tool loads, for
  // the size limits. Postbuild deletes it afterwards; it isn't published.
  build: { manifest: true },
  plugins: [reactRouter()],
})
