// Runs only at build time, to prerender each page (the site has no server).
// React Router's default entry waits for lazily loaded content only for bots
// and the SPA fallback; everywhere else it sends the page in pieces, with the
// tool's interface added later by an inline script. That would leave the
// interface out for anyone without JavaScript, so every page waits for all
// content here. A browser test checks this with JavaScript turned off.
import { createReadableStreamFromReadable } from '@react-router/node'
import { PassThrough } from 'node:stream'
import { renderToPipeableStream } from 'react-dom/server'
import { ServerRouter } from 'react-router'

export const streamTimeout = 5_000

export default function handleRequest(request, responseStatusCode, responseHeaders, routerContext) {
  return new Promise((resolve, reject) => {
    let status = responseStatusCode
    const timeout = setTimeout(() => abort(), streamTimeout + 1000)

    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} url={request.url} />,
      {
        // React also moves large finished sections behind an inline script;
        // without this limit, a tool's interface would still be left out.
        progressiveChunkSize: Number.POSITIVE_INFINITY,
        onAllReady() {
          clearTimeout(timeout)
          const body = new PassThrough()
          responseHeaders.set('Content-Type', 'text/html')
          pipe(body)
          resolve(
            new Response(createReadableStreamFromReadable(body), {
              headers: responseHeaders,
              status,
            }),
          )
        },
        onShellError(error) {
          clearTimeout(timeout)
          reject(error)
        },
        onError(error) {
          // A failed render must fail the build, not publish a broken page.
          status = 500
          console.error(error)
        },
      },
    )
  })
}
