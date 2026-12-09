// A small HAR file for the tests: seven requests of a page load.
const entry = (startedDateTime, time, method, url, status, more = {}) => ({
  startedDateTime,
  time,
  request: { method, url, headers: more.requestHeaders ?? [] },
  response: {
    status,
    headers: more.responseHeaders ?? [],
    content: { size: more.content ?? 0, mimeType: more.mime ?? '' },
    headersSize: more.headersSize ?? 200,
    bodySize: more.body ?? 0,
    ...(more.transfer === undefined ? {} : { _transferSize: more.transfer }),
  },
  ...(more.type ? { _resourceType: more.type } : {}),
})

export const SAMPLE_HAR = {
  log: {
    version: '1.2',
    creator: { name: 'WebInspector', version: '537.36' },
    pages: [{ id: 'page_1', pageTimings: { onContentLoad: 412.5, onLoad: 1380.2 } }],
    entries: [
      entry('2026-03-01T10:00:00.000Z', 180.4, 'GET', 'https://shop.example.com/', 200, {
        type: 'document',
        mime: 'text/html',
        transfer: 15_300,
        requestHeaders: [{ name: 'Cookie', value: 'session=abc' }],
      }),
      entry('2026-03-01T10:00:00.200Z', 95, 'GET', 'https://cdn.example.net/app.js', 200, {
        type: 'script',
        mime: 'application/javascript',
        transfer: 248_000,
      }),
      entry('2026-03-01T10:00:00.210Z', 60, 'GET', 'https://cdn.example.net/site.css', 200, {
        type: 'stylesheet',
        mime: 'text/css',
        transfer: 32_000,
      }),
      entry(
        '2026-03-01T10:00:00.400Z',
        2140,
        'GET',
        'https://shop.example.com/api/products?page=1',
        200,
        {
          type: 'fetch',
          mime: 'application/json',
          transfer: 51_200,
          requestHeaders: [{ name: 'Authorization', value: 'Bearer token' }],
        },
      ),
      entry('2026-03-01T10:00:00.450Z', 310, 'GET', 'https://cdn.example.net/hero.webp', 200, {
        type: 'image',
        mime: 'image/webp',
        transfer: 412_000,
      }),
      entry('2026-03-01T10:00:00.500Z', 45, 'GET', 'https://shop.example.com/favicon.ico', 404, {
        type: 'other',
        mime: 'text/html',
        transfer: 512,
      }),
      entry('2026-03-01T10:00:00.900Z', 30, 'POST', 'https://stats.example.org/collect', 0, {
        type: 'ping',
        transfer: 0,
      }),
    ],
  },
}
