// Reading a curl command line into the request it makes.
import { shellCommands } from '#lib/data/shell-words.js'
import { ToolError } from '#toolkit/tool-error.js'

// Options that take a value, and what the value is for.
const VALUE = {
  '-X': 'method',
  '--request': 'method',
  '-H': 'header',
  '--header': 'header',
  '-d': 'data',
  '--data': 'data',
  '--data-ascii': 'data',
  '--data-binary': 'data',
  '--data-raw': 'dataRaw',
  '--data-urlencode': 'dataUrlencode',
  '--json': 'json',
  '-F': 'form',
  '--form': 'form',
  '--form-string': 'formString',
  '-u': 'user',
  '--user': 'user',
  '--oauth2-bearer': 'bearer',
  '-A': 'userAgent',
  '--user-agent': 'userAgent',
  '-e': 'referer',
  '--referer': 'referer',
  '-b': 'cookie',
  '--cookie': 'cookie',
  '-r': 'range',
  '--range': 'range',
  '--url': 'url',
  '-m': 'maxTime',
  '--max-time': 'maxTime',
}

// Options with a value that changes what is sent, which the converters cannot carry over.
const UNSUPPORTED = [
  '-x',
  '--proxy',
  '-U',
  '--proxy-user',
  '-T',
  '--upload-file',
  '-E',
  '--cert',
  '--key',
  '--cacert',
  '--capath',
  '--resolve',
  '--connect-to',
  '--interface',
  '-K',
  '--config',
  '--unix-socket',
  '--aws-sigv4',
]

// Options with a value that only change how curl itself behaves.
const IGNORED_VALUE = [
  '-o',
  '--output',
  '-w',
  '--write-out',
  '-c',
  '--cookie-jar',
  '-D',
  '--dump-header',
  '--connect-timeout',
  '--retry',
  '--retry-delay',
  '--retry-max-time',
  '--max-redirs',
  '--limit-rate',
  '--trace',
  '--trace-ascii',
  '--stderr',
  '--ciphers',
  '--tls-max',
  '--output-dir',
  '--speed-limit',
  '--speed-time',
  '--keepalive-time',
  '--max-filesize',
  '--proto',
  '--pinnedpubkey',
  '--dns-servers',
  '--create-file-mode',
]

const SWITCH = {
  '-L': 'location',
  '--location': 'location',
  '--location-trusted': 'location',
  '-k': 'insecure',
  '--insecure': 'insecure',
  '-I': 'head',
  '--head': 'head',
  '-G': 'get',
  '--get': 'get',
}

// Switches that only change how curl itself behaves or what it prints.
const IGNORED_SWITCH = new Set(
  '-s -S -v -i -f -# -N -O -J -n -4 -6 -g -q -Z --silent --show-error --verbose --include --fail --fail-with-body --fail-early --progress-bar --no-progress-meter --no-buffer --remote-name --remote-name-all --remote-header-name --netrc --ipv4 --ipv6 --globoff --compressed --http1.0 --http1.1 --http2 --http2-prior-knowledge --http3 --tlsv1 --tlsv1.0 --tlsv1.1 --tlsv1.2 --tlsv1.3 --ssl --ssl-reqd --no-keepalive --tcp-nodelay --tcp-fastopen --path-as-is --raw --tr-encoding --disable --parallel --create-dirs --styled-output --no-styled-output --basic --no-alpn --no-sessionid --post301 --post302 --post303 --xattr --suppress-connect-headers'.split(
    ' ',
  ),
)

// As curl does it: all but letters, digits and - . _ ~ is escaped, and a space becomes a plus.
const encode = (text) =>
  encodeURIComponent(text)
    .replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/%20/g, '+')

/** One --data-urlencode value, as curl encodes it. */
function urlencoded(value, notes) {
  const at = value.search(/[=@]/)
  if (at === -1) return encode(value)
  const name = value.slice(0, at) === '' ? '' : `${value.slice(0, at)}=`
  if (value[at] === '=') return name + encode(value.slice(at + 1))
  const file = value.slice(at + 1)
  notes.push(
    `Part of the body comes from the file ${file}: put its contents, URL-encoded, in its place.`,
  )
  return `${name}<contents of ${file}>`
}

/**
 * Reads a curl command into { url, method, headers, data, form, auth,
 * insecure, timeout, notes }. `headers` is a list of [name, value]; `data` is
 * the body as text, or null; `form` is null or a list of multipart fields
 * { name, value } or { name, file }; `auth` is null or { user, password };
 * `notes` says what could not be carried over.
 */
export function parseCurl(text) {
  const words = shellCommands(text.replace(/^\s*[$>#]\s+/, ''))
    // Leading "sudo" and VAR=value words come before the program name.
    .map((command) => command.slice(command.findIndex((word) => !/^(sudo|\w+=.*)$/.test(word))))
    // A Windows path loses its backslashes to the shell rules, so only the end is looked at.
    .find((command) => /curl(\.exe)?$/i.test(command[0]))
  if (!words) throw new ToolError('Paste a command that starts with curl.')

  const request = { headers: [], form: null, auth: null, insecure: false, timeout: null }
  const notes = []
  const urls = []
  const data = []
  const set = {}
  const take = (key, value, flag) => {
    switch (key) {
      case 'method':
        request.method = value.toUpperCase()
        break
      case 'header': {
        const [, name, colon, rest] = /^([^:;]*)([:;]?)([^]*)$/.exec(value)
        // "Name:" with nothing after it tells curl to leave a header out.
        if (name.trim() !== '' && (colon === ';' || rest.trim() !== '')) {
          request.headers.push([name.trim(), colon === ';' ? '' : rest.trim()])
        }
        break
      }
      case 'data':
        if (value.startsWith('@')) {
          notes.push(
            `The body comes from the file ${value.slice(1)}: put its contents in its place.`,
          )
          data.push(`<contents of ${value.slice(1)}>`)
        } else data.push(value)
        break
      case 'dataRaw':
        data.push(value)
        break
      case 'dataUrlencode':
        data.push(urlencoded(value, notes))
        break
      case 'json':
        data.push(value)
        set.json = true
        break
      case 'form':
      case 'formString': {
        const [, name, content] = /^([^=]*)=?([^]*)$/.exec(value)
        const file = key === 'form' && /^[@<]/.test(content)
        // After the file name may come ";type=image/png" and the like.
        const field = file
          ? { name, file: content.slice(1).split(';')[0] }
          : { name, value: content }
        request.form = [...(request.form ?? []), field]
        break
      }
      case 'user': {
        const colon = value.indexOf(':')
        request.auth =
          colon === -1
            ? { user: value, password: '' }
            : { user: value.slice(0, colon), password: value.slice(colon + 1) }
        break
      }
      case 'bearer':
        request.headers.push(['Authorization', `Bearer ${value}`])
        break
      case 'userAgent':
        request.headers.push(['User-Agent', value])
        break
      case 'referer':
        request.headers.push(['Referer', value])
        break
      case 'cookie':
        if (value.includes('=')) request.headers.push(['Cookie', value])
        else notes.push(`Cookies were read from the file ${value}.`)
        break
      case 'range':
        request.headers.push(['Range', `bytes=${value}`])
        break
      case 'url':
        urls.push(value)
        break
      case 'maxTime':
        if (Number(value) > 0) request.timeout = Number(value)
        break
      case 'unsupported':
        notes.push(`${flag} ${value} is not carried over.`)
        break
      // 'ignored': nothing to do.
    }
  }
  const kindOf = (flag) =>
    VALUE[flag] ??
    (UNSUPPORTED.includes(flag) ? 'unsupported' : IGNORED_VALUE.includes(flag) ? 'ignored' : null)
  const flip = (flag) => {
    if (SWITCH[flag]) set[SWITCH[flag]] = true
    else if (!IGNORED_SWITCH.has(flag))
      notes.push(`${flag} is not an option this tool knows; it was left out.`)
  }

  for (let i = 1; i < words.length; i++) {
    const word = words[i]
    if (word.startsWith('--') && word.length > 2) {
      const kind = kindOf(word)
      if (kind) take(kind, words[++i] ?? '', word)
      else flip(word)
    } else if (word.startsWith('-') && word.length > 1 && word !== '--') {
      // Short options can be joined (-sSL), and a value can follow at once (-XPOST).
      for (let at = 1; at < word.length; at++) {
        const flag = `-${word[at]}`
        const kind = kindOf(flag)
        if (!kind) {
          flip(flag)
          continue
        }
        const rest = word.slice(at + 1)
        take(kind, rest !== '' ? rest : (words[++i] ?? ''), flag)
        break
      }
    } else if (word !== '--') urls.push(word)
  }

  if (urls.length === 0) throw new ToolError('This curl command has no address to fetch.')
  if (urls.length > 1) {
    notes.push(`Only the first of the ${urls.length} addresses is used; curl would fetch them all.`)
  }
  // Like curl, take an address without a scheme as http.
  let url = /^[a-z][a-z0-9+.-]*:\/\//i.test(urls[0]) ? urls[0] : `http://${urls[0]}`
  let body = data.length > 0 ? data.join('&') : null
  if (set.get && body !== null) {
    url += (url.includes('?') ? '&' : '?') + body
    body = null
  }
  if (request.form && body !== null) {
    notes.push(
      'The command has both form fields (-F) and data (-d); curl refuses that. The data was left out.',
    )
    body = null
  }
  const has = (name) => request.headers.some(([header]) => header.toLowerCase() === name)
  if (set.json) {
    if (!has('content-type')) request.headers.push(['Content-Type', 'application/json'])
    if (!has('accept')) request.headers.push(['Accept', 'application/json'])
  }
  // What curl sends with -d unless told otherwise.
  if (body !== null && !has('content-type')) {
    request.headers.push(['Content-Type', 'application/x-www-form-urlencoded'])
  }
  const method =
    request.method ?? (set.head ? 'HEAD' : body !== null || request.form ? 'POST' : 'GET')
  return { ...request, url, method, data: body, insecure: Boolean(set.insecure), notes }
}
