import { parseUserAgent } from '#lib/net/user-agent.js'
import { splitLines } from '#lib/text/lines.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'User-Agent header'
export const outputLabel = 'What it says'

const NAMES = { browser: 'Browser', bot: 'Bot', tool: 'Program' }

function describe(line) {
  const ua = parseUserAgent(line)
  if (!ua.browser && !ua.system) {
    throw new ToolError(
      'Nothing in this text is a browser, bot or program this tool knows. A User-Agent header looks like Mozilla/5.0 (Windows NT 10.0; Win64; x64) …',
    )
  }
  const rows = [
    [NAMES[ua.kind], ua.browser && [ua.browser, ua.version].filter(Boolean).join(' ')],
    ['Engine', ua.engine],
    ['Operating system', ua.system],
    ['Device', [ua.device, ua.model && `(${ua.model})`].filter(Boolean).join(' ')],
    ['Processor', ua.cpu],
  ]
  const lines = rows.filter(([, value]) => value).map(([name, value]) => `${name}: ${value}`)
  if (!ua.browser) lines.unshift('Browser: not recognized')
  return [...lines, ...ua.notes.map((note) => `Note: ${note}`)].join('\n')
}

export function run(input) {
  const lines = splitLines(input).filter((line) => line.trim() !== '')
  if (lines.length === 0) throw new ToolError('Paste a User-Agent header to read.')
  if (lines.length === 1) return describe(lines[0])
  return lines.map((line) => `${line.trim()}\n${describe(line)}`).join('\n\n')
}

export const examples = [
  {
    input:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    output:
      'Browser: Chrome 131.0.0.0\nEngine: Blink\nOperating system: Windows 10 or 11\nDevice: Desktop or laptop\nProcessor: 64-bit x86\nNote: Windows 11 also reports itself as Windows NT 10.0, so the two cannot be told apart.\nNote: Only the major version is real; Chrome-based browsers report the rest as zeros.',
  },
  {
    input:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1\n\nUser-Agent: Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A.231005.007) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36',
    output:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1\nBrowser: Safari 18.1\nEngine: WebKit\nOperating system: iOS 18.1\nDevice: Phone\n\nUser-Agent: Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A.231005.007) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36\nBrowser: Samsung Internet 25.0\nEngine: Blink\nOperating system: Android 14\nDevice: Phone (SM-S918B)',
  },
  {
    input: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    output: 'Bot: Googlebot',
  },
  { input: 'curl/8.7.1', output: 'Program: curl 8.7.1' },
  {
    input: 'Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 SomethingNew/1.0',
    output:
      'Browser: not recognized\nOperating system: Linux\nDevice: Desktop or laptop\nProcessor: 64-bit x86',
  },
]

export const invalid = ['hello there', '12345']
