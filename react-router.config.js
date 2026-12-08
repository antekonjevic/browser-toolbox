import { sitePaths } from './scripts/tool-folders.js'

/** @type {import('@react-router/dev/config').Config} */
export default {
  appDirectory: 'src',
  buildDirectory: 'dist',
  // Static site: every listed address is prerendered to HTML, everything else
  // falls back to the SPA shell (__spa-fallback.html). "/404/" becomes 404.html
  // in scripts/postbuild.js.
  ssr: false,
  prerender: () => [...sitePaths(), '/404/'],
}
