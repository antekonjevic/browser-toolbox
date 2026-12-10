import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'Safe Links address, or text that has some'
export const outputLabel = 'Original'

// Microsoft rewrites links through one of these hosts, by region and cloud.
const SAFE_LINK =
  /https?:\/\/[\w.-]*safelinks\.protection\.(?:outlook\.com|office365\.us|partner\.outlook\.cn)\/[^\s<>"')\]]*/gi

// Only the query is read. Browsers do not agree on which host names are
// addresses at all, and the pattern above has already found the host.
function original(link) {
  // Copied out of HTML source, the "&" between parameters is written "&amp;".
  const [address] = link.replace(/&amp;/gi, '&').split('#')
  const query = address.split('?').slice(1).join('?')
  return new URLSearchParams(query).get('url')
}

export function run(input) {
  let found = 0
  const output = input.replace(SAFE_LINK, (link) => {
    const target = original(link)
    if (!target) return link
    found++
    return target
  })
  if (found === 0) {
    throw new ToolError(
      'There is no Safe Links address here. One starts with https:// and has safelinks.protection.outlook.com in it.',
    )
  }
  return output
}

export const examples = [
  {
    input:
      'https://nam02.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Freport%3Fid%3D42%26lang%3Den&data=05%7C02%7Cada%40example.org%7C0a1b2c3d&sdata=abc123%3D&reserved=0',
    output: 'https://example.com/report?id=42&lang=en',
  },
  {
    input:
      'Hi, see <https://eur01.safelinks.protection.outlook.com/?url=http%3A%2F%2Fexample.org%2Fa%20b&amp;data=05&amp;reserved=0> and\n(https://gcc02.safelinks.protection.office365.us/?url=https%3A%2F%2Fexample.net%2F&data=x).\nNot rewritten: https://example.com/plain and https://x.safelinks.protection.outlook.com/?data=1 and https://y.safelinks.protection.outlook.com/#?url=x',
    output:
      'Hi, see <http://example.org/a b> and\n(https://example.net/).\nNot rewritten: https://example.com/plain and https://x.safelinks.protection.outlook.com/?data=1 and https://y.safelinks.protection.outlook.com/#?url=x',
  },
]

export const invalid = [
  'https://example.com/?url=https%3A%2F%2Fexample.org',
  'https://nam02.safelinks.protection.outlook.com/?data=1',
]
