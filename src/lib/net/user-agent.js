// Reading a browser's User-Agent header: which browser, engine, operating
// system and kind of device it names.

const version = (text) => text?.replace(/_/g, '.')

// Programs that are not browsers. [pattern, name]; the first group is the version.
const TOOLS = [
  [/\bcurl\/([\d.]+)/i, 'curl'],
  [/\bWget\/([\d.]+)/i, 'Wget'],
  [/\bpython-requests\/([\d.]+)/i, 'Python Requests'],
  [/\bPython-urllib\/([\d.]+)/i, 'Python urllib'],
  [/\baiohttp\/([\d.]+)/i, 'aiohttp'],
  [/\bhttpx\/([\d.]+)/i, 'HTTPX'],
  [/\bPostmanRuntime\/([\d.]+)/i, 'Postman'],
  [/\binsomnia\/([\d.]+)/i, 'Insomnia'],
  [/\bokhttp\/([\d.]+)/i, 'OkHttp'],
  [/\bGo-http-client\/([\d.]+)/i, 'Go HTTP client'],
  [/\baxios\/([\d.]+)/i, 'Axios'],
  [/\bnode-fetch\/?([\d.]+)?/i, 'node-fetch'],
  [/\bundici\/?([\d.]+)?/i, 'Node.js fetch (undici)'],
  [/\bDeno\/([\d.]+)/i, 'Deno'],
  [/\bBun\/([\d.]+)/i, 'Bun'],
  [/\bApache-HttpClient\/([\d.]+)/i, 'Apache HttpClient'],
  [/\bJava\/([\d._]+)/i, 'Java'],
  [/\bDart\/([\d.]+)/i, 'Dart'],
  [/\bGuzzleHttp\/([\d.]+)/i, 'Guzzle (PHP)'],
  [/\blibwww-perl\/([\d.]+)/i, 'libwww-perl'],
  [/\bHTTPie\/([\d.]+)/i, 'HTTPie'],
  [/\bgit\/([\d.]+)/i, 'Git'],
]

// Crawlers and link previewers. [pattern, name]
const BOTS = [
  [/Googlebot(?:-(\w+))?/i, 'Googlebot'],
  [/bingbot/i, 'Bingbot'],
  [/DuckDuckBot/i, 'DuckDuckBot'],
  [/YandexBot/i, 'YandexBot'],
  [/Baiduspider/i, 'Baiduspider'],
  [/Applebot/i, 'Applebot'],
  [/facebookexternalhit/i, 'Facebook link preview'],
  [/Twitterbot/i, 'X (Twitter) link preview'],
  [/Slackbot/i, 'Slack link preview'],
  [/LinkedInBot/i, 'LinkedIn link preview'],
  [/Discordbot/i, 'Discord link preview'],
  [/WhatsApp\//i, 'WhatsApp link preview'],
  [/TelegramBot/i, 'Telegram link preview'],
  [/GPTBot/i, 'GPTBot (OpenAI)'],
  [/ChatGPT-User/i, 'ChatGPT browsing'],
  [/ClaudeBot/i, 'ClaudeBot (Anthropic)'],
  [/PerplexityBot/i, 'PerplexityBot'],
  [/CCBot/i, 'Common Crawl'],
  [/AhrefsBot/i, 'AhrefsBot'],
  [/SemrushBot/i, 'SemrushBot'],
  [/MJ12bot/i, 'Majestic'],
  [/DotBot/i, 'DotBot'],
  [/UptimeRobot/i, 'UptimeRobot'],
  [/Pingdom/i, 'Pingdom'],
  [/HeadlessChrome/i, 'Headless Chrome'],
  [/Lighthouse/i, 'Lighthouse'],
]

// Browsers, most specific first: nearly every one also says "Chrome" and "Safari".
const BROWSERS = [
  [/\bEdg(?:e|A|iOS)?\/([\d.]+)/, 'Microsoft Edge'],
  [/\bOPR\/([\d.]+)/, 'Opera'],
  [/\bOpera Mini\/([\d.]+)/, 'Opera Mini'],
  [/\bOpera\/.*Version\/([\d.]+)|\bOpera[/ ]([\d.]+)/, 'Opera'],
  [/\bSamsungBrowser\/([\d.]+)/, 'Samsung Internet'],
  [/\bVivaldi\/([\d.]+)/, 'Vivaldi'],
  [/\bYaBrowser\/([\d.]+)/, 'Yandex Browser'],
  [/\bUCBrowser\/([\d.]+)/, 'UC Browser'],
  [/\bDuckDuckGo\/([\d.]+)/, 'DuckDuckGo'],
  [/\bBrave\/([\d.]+)/, 'Brave'],
  [/\bSilk\/([\d.]+)/, 'Amazon Silk'],
  [/\bFBAN\/|\bFBAV\/([\d.]+)/, 'Facebook in-app browser'],
  [/\bInstagram ([\d.]+)/, 'Instagram in-app browser'],
  [/\bFxiOS\/([\d.]+)/, 'Firefox'],
  [/\bFirefox\/([\d.]+)/, 'Firefox'],
  [/\bCriOS\/([\d.]+)/, 'Chrome'],
  [/\bChromium\/([\d.]+)/, 'Chromium'],
  [/\bChrome\/([\d.]+)/, 'Chrome'],
  // The browser old Android versions came with calls itself Safari.
  [/\bAndroid\b.*\bVersion\/([\d.]+)/, 'Android Browser'],
  [/\bVersion\/([\d.]+).*\bSafari\//, 'Safari'],
  [/\bMSIE ([\d.]+)/, 'Internet Explorer'],
  [/\bTrident\/.*\brv:([\d.]+)/, 'Internet Explorer'],
  // Without "Version/", the number after "Safari/" is WebKit's, not the browser's.
  [/\bSafari\//, 'Safari'],
]

const WINDOWS = {
  '10.0': '10 or 11',
  6.3: '8.1',
  6.2: '8',
  6.1: '7',
  '6.0': 'Vista',
  5.2: 'XP (64-bit) or Server 2003',
  5.1: 'XP',
}

function findSystem(ua) {
  let match
  if ((match = /Windows NT ([\d.]+)/.exec(ua)))
    return `Windows ${WINDOWS[match[1]] ?? `NT ${match[1]}`}`
  if (/Windows Phone/.test(ua)) return 'Windows Phone'
  if ((match = /\b(iPhone|iPad|iPod)\b.*?\bOS ([\d_]+)/.exec(ua))) {
    return `${match[1] === 'iPad' ? 'iPadOS' : 'iOS'} ${version(match[2])}`
  }
  if ((match = /Android ([\d.]+)/.exec(ua))) return `Android ${match[1]}`
  if (/Android/.test(ua)) return 'Android'
  if ((match = /Mac OS X ([\d_.]+)/.exec(ua))) return `macOS ${version(match[1])}`
  if (/Macintosh|Mac OS X/.test(ua)) return 'macOS'
  if (/CrOS/.test(ua)) return 'ChromeOS'
  if ((match = /\b(Ubuntu|Fedora|Debian)\b/.exec(ua))) return `${match[1]} Linux`
  if (/Linux|X11/.test(ua)) return 'Linux'
  return null
}

function findEngine(ua, browser) {
  if (/\bEdge\/\d/.test(ua)) return 'EdgeHTML'
  if (/Trident\/|MSIE /.test(ua)) return 'Trident'
  if (/Presto\//.test(ua)) return 'Presto'
  if (/\bGecko\/\d.*\bFirefox\//.test(ua)) return 'Gecko'
  // Every browser on iPhone and iPad has had to use WebKit.
  if (/\b(iPhone|iPad|iPod)\b/.test(ua) && /AppleWebKit\//.test(ua)) return 'WebKit'
  if (/Chrom(e|ium)\/\d/.test(ua)) return 'Blink'
  if (/AppleWebKit\//.test(ua)) return 'WebKit'
  return browser === 'Firefox' ? 'Gecko' : null
}

function findDevice(ua) {
  if (
    /\b(SmartTV|SMART-TV|Smart TV|AppleTV|CrKey|Tizen.*\bTV\b|Web0S|WebOS.*\bTV\b|BRAVIA|Roku)/i.test(
      ua,
    )
  ) {
    return 'TV'
  }
  if (/PlayStation|Xbox|Nintendo/i.test(ua)) return 'Game console'
  if (/\biPad\b|Tablet|Kindle|Silk\//.test(ua)) return 'Tablet'
  // An Android tablet is an Android device that does not say "Mobile".
  if (/Android/.test(ua) && !/Mobile/.test(ua)) return 'Tablet'
  if (/Mobi|iPhone|iPod|Android|Windows Phone/.test(ua)) return 'Phone'
  return findSystem(ua) ? 'Desktop or laptop' : null
}

function findCpu(ua) {
  if (/\b(aarch64|arm64|ARM64)\b/.test(ua)) return '64-bit ARM'
  if (/\b(Win64|x64|x86_64|amd64|WOW64)\b/i.test(ua)) return '64-bit x86'
  if (/\b(i[3-6]86|x86)\b/.test(ua)) return '32-bit x86'
  return null
}

/**
 * What a User-Agent header says, as { browser, version, engine, system,
 * device, cpu, model, kind, notes }. Parts it does not name are null. `kind` is
 * "browser", "bot" or "tool"; `notes` explains values that browsers no longer
 * report truthfully.
 */
export function parseUserAgent(text) {
  const ua = text.trim().replace(/^User-Agent:\s*/i, '')
  const notes = []
  const base = { engine: null, system: null, device: null, cpu: null, model: null, notes }

  for (const [pattern, name] of BOTS) {
    const match = pattern.exec(ua)
    if (!match) continue
    const flavor = name === 'Googlebot' && match[1] ? ` (${match[1]})` : ''
    return {
      ...base,
      kind: 'bot',
      browser: name + flavor,
      version: null,
      system: findSystem(ua),
    }
  }
  const mozilla = /^Mozilla\/\d/.test(ua)
  if (!mozilla) {
    for (const [pattern, name] of TOOLS) {
      const match = pattern.exec(ua)
      if (match)
        return {
          ...base,
          kind: 'tool',
          browser: name,
          version: version(match[1]) ?? null,
          system: findSystem(ua),
        }
    }
  }
  if (/bot\b|crawler|spider|scraper/i.test(ua)) {
    const [, name] = /([\w-]*(?:bot|crawler|spider|scraper)[\w-]*)/i.exec(ua)
    return {
      ...base,
      kind: 'bot',
      browser: name,
      version: null,
      system: findSystem(ua),
    }
  }

  let browser = null
  let found = null
  for (const [pattern, name] of BROWSERS) {
    const match = pattern.exec(ua)
    if (!match) continue
    browser = name
    found = match[1] ?? match[2] ?? null
    break
  }
  const system = findSystem(ua)
  const model =
    /Android [\d.]+; (?:[a-z]{2}[-_][A-Za-z]{2}; )?([^;)]+?)(?: Build\/[^;)]+)?\)/.exec(ua)?.[1] ??
    null

  // What browsers stopped reporting, to make people harder to track.
  if (/Windows NT 10\.0/.test(ua)) {
    notes.push(
      'Windows 11 also reports itself as Windows NT 10.0, so the two cannot be told apart.',
    )
  }
  if (/Mac OS X 10[_.]15[_.]7/.test(ua)) {
    notes.push('Browsers stopped updating the macOS version at 10.15.7; the real one may be newer.')
  }
  if (/Android 10; K\)/.test(ua)) {
    notes.push(
      'Chrome reports every phone as "Android 10; K": the real version and model are hidden.',
    )
  }
  if (found && /^\d+\.0\.0\.0$/.test(found)) {
    notes.push('Only the major version is real; Chrome-based browsers report the rest as zeros.')
  }
  if (/Macintosh/.test(ua) && browser === 'Safari') {
    notes.push('An iPad that asks for the desktop site sends this same header.')
  }

  return {
    kind: 'browser',
    browser,
    version: found,
    engine: findEngine(ua, browser),
    system,
    device: findDevice(ua),
    cpu: findCpu(ua),
    model: model === 'K' ? null : model,
    notes,
  }
}
