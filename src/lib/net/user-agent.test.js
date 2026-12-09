import { describe, expect, it } from 'vitest'
import { parseUserAgent } from './user-agent.js'

// [the header, [kind, browser, version, engine, system, device, cpu, model]]
const CASES = [
  [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    [
      'browser',
      'Chrome',
      '131.0.0.0',
      'Blink',
      'Windows 10 or 11',
      'Desktop or laptop',
      '64-bit x86',
      null,
    ],
  ],
  [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.86',
    [
      'browser',
      'Microsoft Edge',
      '131.0.2903.86',
      'Blink',
      'Windows 10 or 11',
      'Desktop or laptop',
      '64-bit x86',
      null,
    ],
  ],
  [
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15',
    ['browser', 'Safari', '17.6', 'WebKit', 'macOS 10.15.7', 'Desktop or laptop', null, null],
  ],
  [
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0',
    ['browser', 'Firefox', '133.0', 'Gecko', 'macOS 10.15', 'Desktop or laptop', null, null],
  ],
  [
    'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
    [
      'browser',
      'Firefox',
      '133.0',
      'Gecko',
      'Ubuntu Linux',
      'Desktop or laptop',
      '64-bit x86',
      null,
    ],
  ],
  [
    'Mozilla/5.0 (X11; Linux aarch64) AppleWebKit/537.36 (KHTML, like Gecko) Chromium/120.0.6099.71 Safari/537.36',
    [
      'browser',
      'Chromium',
      '120.0.6099.71',
      'Blink',
      'Linux',
      'Desktop or laptop',
      '64-bit ARM',
      null,
    ],
  ],
  [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1',
    ['browser', 'Safari', '17.6', 'WebKit', 'iOS 17.6.1', 'Phone', null, null],
  ],
  [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.153 Mobile/15E148 Safari/604.1',
    ['browser', 'Chrome', '126.0.6478.153', 'WebKit', 'iOS 17.5', 'Phone', null, null],
  ],
  [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/127.0 Mobile/15E148 Safari/605.1.15',
    ['browser', 'Firefox', '127.0', 'WebKit', 'iOS 17.5', 'Phone', null, null],
  ],
  [
    'Mozilla/5.0 (iPad; CPU OS 16_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1',
    ['browser', 'Safari', '16.6', 'WebKit', 'iPadOS 16.7', 'Tablet', null, null],
  ],
  [
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    ['browser', 'Chrome', '131.0.0.0', 'Blink', 'Android 10', 'Phone', null, null],
  ],
  [
    'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36',
    ['browser', 'Samsung Internet', '23.0', 'Blink', 'Android 13', 'Phone', null, 'SM-S918B'],
  ],
  [
    'Mozilla/5.0 (Linux; Android 12; SM-X906C Build/QP1A.190711.020) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/80.0.3987.119 Safari/537.36',
    ['browser', 'Chrome', '80.0.3987.119', 'Blink', 'Android 12', 'Tablet', null, 'SM-X906C'],
  ],
  [
    'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0',
    ['browser', 'Firefox', '133.0', 'Gecko', 'Android 14', 'Phone', null, null],
  ],
  [
    'Mozilla/5.0 (Windows NT 6.1; WOW64; Trident/7.0; rv:11.0) like Gecko',
    [
      'browser',
      'Internet Explorer',
      '11.0',
      'Trident',
      'Windows 7',
      'Desktop or laptop',
      '64-bit x86',
      null,
    ],
  ],
  [
    'Mozilla/4.0 (compatible; MSIE 8.0; Windows NT 5.1; Trident/4.0)',
    [
      'browser',
      'Internet Explorer',
      '8.0',
      'Trident',
      'Windows XP',
      'Desktop or laptop',
      null,
      null,
    ],
  ],
  [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/42.0.2311.135 Safari/537.36 Edge/12.10240',
    [
      'browser',
      'Microsoft Edge',
      '12.10240',
      'EdgeHTML',
      'Windows 10 or 11',
      'Desktop or laptop',
      '64-bit x86',
      null,
    ],
  ],
  [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 OPR/115.0.0.0',
    [
      'browser',
      'Opera',
      '115.0.0.0',
      'Blink',
      'Windows 10 or 11',
      'Desktop or laptop',
      '64-bit x86',
      null,
    ],
  ],
  [
    'Opera/9.80 (Windows NT 6.0; U; en) Presto/2.12.388 Version/12.14',
    ['browser', 'Opera', '12.14', 'Presto', 'Windows Vista', 'Desktop or laptop', null, null],
  ],
  [
    'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    [
      'browser',
      'Chrome',
      '131.0.0.0',
      'Blink',
      'ChromeOS',
      'Desktop or laptop',
      '64-bit x86',
      null,
    ],
  ],
  [
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    ['bot', 'Googlebot', null, null, null, null, null, null],
  ],
  ['Googlebot-Image/1.0', ['bot', 'Googlebot (Image)', null, null, null, null, null, null]],
  [
    'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    ['bot', 'Googlebot', null, null, 'Android 6.0.1', null, null, null],
  ],
  [
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    ['bot', 'Facebook link preview', null, null, null, null, null, null],
  ],
  [
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
    ['bot', 'GPTBot (OpenAI)', null, null, null, null, null, null],
  ],
  ['curl/8.7.1', ['tool', 'curl', '8.7.1', null, null, null, null, null]],
  ['python-requests/2.32.3', ['tool', 'Python Requests', '2.32.3', null, null, null, null, null]],
  ['PostmanRuntime/7.43.0', ['tool', 'Postman', '7.43.0', null, null, null, null, null]],
  ['Go-http-client/2.0', ['tool', 'Go HTTP client', '2.0', null, null, null, null, null]],
  ['node-fetch', ['tool', 'node-fetch', null, null, null, null, null, null]],
  ['Java/17.0_9', ['tool', 'Java', '17.0.9', null, null, null, null, null]],
  ['okhttp/4.12.0', ['tool', 'OkHttp', '4.12.0', null, null, null, null, null]],
  [
    'MyCrawler-bot/1.0 (+https://example.com/bot)',
    ['bot', 'MyCrawler-bot', null, null, null, null, null, null],
  ],
  [
    'Mozilla/5.0 (compatible; SomeSpider/2.0)',
    ['bot', 'SomeSpider', null, null, null, null, null, null],
  ],
  [
    'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) 85.0.4183.93/6.0 TV Safari/537.36',
    ['browser', 'Safari', null, 'WebKit', 'Linux', 'TV', null, null],
  ],
  [
    'Mozilla/5.0 (PlayStation; PlayStation 5/2.26) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0 Safari/605.1.15',
    ['browser', 'Safari', '13.0', 'WebKit', null, 'Game console', null, null],
  ],
  [
    'Mozilla/5.0 (Linux; Android 9; KFMAWI) AppleWebKit/537.36 (KHTML, like Gecko) Silk/108.5.1 like Chrome/108.0.5359.220 Safari/537.36',
    ['browser', 'Amazon Silk', '108.5.1', 'Blink', 'Android 9', 'Tablet', null, 'KFMAWI'],
  ],
  [
    'Mozilla/5.0 (Windows Phone 10.0; Android 6.0.1; Microsoft; Lumia 950) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/52.0.2743.116 Mobile Safari/537.36 Edge/15.15254',
    ['browser', 'Microsoft Edge', '15.15254', 'EdgeHTML', 'Windows Phone', 'Phone', null, null],
  ],
  [
    'Mozilla/5.0 (Windows NT 5.2; i686) Gecko/20100101 Firefox/52.0',
    [
      'browser',
      'Firefox',
      '52.0',
      'Gecko',
      'Windows XP (64-bit) or Server 2003',
      'Desktop or laptop',
      '32-bit x86',
      null,
    ],
  ],
  [
    'Mozilla/5.0 (Windows NT 11.5) Firefox/200.0',
    ['browser', 'Firefox', '200.0', 'Gecko', 'Windows NT 11.5', 'Desktop or laptop', null, null],
  ],
  [
    'Mozilla/5.0 (Macintosh) AppleWebKit/600 Safari/600',
    ['browser', 'Safari', null, 'WebKit', 'macOS', 'Desktop or laptop', null, null],
  ],
  [
    'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 Chrome/90.0.1.2 Mobile Safari/537.36',
    ['browser', 'Chrome', '90.0.1.2', 'Blink', 'Android', 'Phone', null, null],
  ],
  [
    'Mozilla/5.0 (X11; Fedora; Linux i686; rv:60.0) Gecko/20100101 Firefox/60.0',
    [
      'browser',
      'Firefox',
      '60.0',
      'Gecko',
      'Fedora Linux',
      'Desktop or laptop',
      '32-bit x86',
      null,
    ],
  ],
  ['Mozilla/5.0 (Unknown) Something/1.0', ['browser', null, null, null, null, null, null, null]],
  [
    'Mozilla/5.0 (Linux; U; Android 4.4.2; en-us; GT-I9505 Build/KOT49H) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Mobile Safari/534.30',
    ['browser', 'Android Browser', '4.0', 'WebKit', 'Android 4.4.2', 'Phone', null, 'GT-I9505'],
  ],
  [
    'Mozilla/5.0 (Linux; Android 11; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0.0.0 Mobile Safari/537.36',
    ['bot', 'Headless Chrome', null, null, 'Android 11', null, null, null],
  ],
  [
    'Mozilla/5.0 (Windows NT 10.0; ARM64) Firefox/120.0',
    [
      'browser',
      'Firefox',
      '120.0',
      'Gecko',
      'Windows 10 or 11',
      'Desktop or laptop',
      '64-bit ARM',
      null,
    ],
  ],
]

describe('parseUserAgent', () => {
  it.each(CASES)('reads %s', (header, expected) => {
    const { kind, browser, version, engine, system, device, cpu, model } = parseUserAgent(header)
    expect([kind, browser, version, engine, system, device, cpu, model]).toEqual(expected)
  })

  it('says what a header no longer tells', () => {
    const notes = (header) => parseUserAgent(header).notes
    const chrome =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    expect(notes(chrome)).toEqual([
      'Windows 11 also reports itself as Windows NT 10.0, so the two cannot be told apart.',
      'Only the major version is real; Chrome-based browsers report the rest as zeros.',
    ])
    expect(
      notes(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15',
      ),
    ).toEqual([
      'Browsers stopped updating the macOS version at 10.15.7; the real one may be newer.',
      'An iPad that asks for the desktop site sends this same header.',
    ])
    expect(
      notes(
        'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
      )[0],
    ).toMatch(/the real version and model are hidden/)
    expect(notes('curl/8.7.1')).toEqual([])
    expect(notes('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0')).toEqual(
      [],
    )
  })

  it('reads an empty or unknown header as an unknown browser', () => {
    expect(parseUserAgent('')).toEqual({
      kind: 'browser',
      browser: null,
      version: null,
      engine: null,
      system: null,
      device: null,
      cpu: null,
      model: null,
      notes: [],
    })
  })
})
