// Writes an HTTP request (as read from a curl command) as code: JavaScript
// fetch, Python with Requests, and Go with net/http.

/** The body as a JSON value when the request says it is JSON and it parses; otherwise undefined. */
function jsonBody({ headers, data }) {
  const type = headers.find(([name]) => name.toLowerCase() === 'content-type')?.[1] ?? ''
  if (data === null || !/json/i.test(type)) return undefined
  try {
    return JSON.parse(data)
  } catch {
    return undefined
  }
}

const isObject = (value) => typeof value === 'object' && value !== null

/** A short list of plain values reads best on one line. */
const inline = (value, items) =>
  Array.isArray(value) && !value.some(isObject) && items.join(', ').length <= 60

// ── JavaScript ──────────────────────────────────────────────────────────────

const jsString = (text) =>
  `'${JSON.stringify(text).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`
const jsKey = (key) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : jsString(key))

/** A JSON value as a JavaScript literal, indented by `level`. */
function jsLiteral(value, level) {
  if (typeof value === 'string') return jsString(value)
  if (!isObject(value)) return String(value)
  const pad = '  '.repeat(level + 1)
  const items = Array.isArray(value)
    ? value.map((item) => jsLiteral(item, level + 1))
    : Object.entries(value).map(([key, item]) => `${jsKey(key)}: ${jsLiteral(item, level + 1)}`)
  if (items.length === 0) return Array.isArray(value) ? '[]' : '{}'
  if (inline(value, items)) return `[${items.join(', ')}]`
  const [open, close] = Array.isArray(value) ? '[]' : '{}'
  return `${open}\n${items.map((item) => `${pad}${item},\n`).join('')}${'  '.repeat(level)}${close}`
}

const comments = (notes, mark) => notes.map((note) => `${mark} ${note}\n`).join('')

/** The request as JavaScript that uses fetch. */
export function toFetch(request) {
  const { url, method, headers, data, form, auth, insecure, timeout } = request
  const notes = [...request.notes]
  if (insecure) notes.push('fetch cannot skip certificate checks, as curl does with --insecure.')
  const lines = []
  if (form) {
    lines.push('const form = new FormData()')
    for (const field of form) {
      lines.push(
        'file' in field
          ? `form.append(${jsString(field.name)}, file) // a File or Blob with the contents of ${field.file}`
          : `form.append(${jsString(field.name)}, ${jsString(field.value)})`,
      )
    }
    lines.push('')
  }
  const options = []
  if (method !== 'GET') options.push(`method: ${jsString(method)}`)
  const entries = headers.map(([name, value]) => `${jsKey(name)}: ${jsString(value)}`)
  if (auth)
    entries.push(`Authorization: 'Basic ' + btoa(${jsString(`${auth.user}:${auth.password}`)})`)
  if (entries.length > 0) {
    options.push(`headers: {\n${entries.map((entry) => `    ${entry},\n`).join('')}  }`)
  }
  const json = jsonBody(request)
  if (form) options.push('body: form')
  else if (json !== undefined) options.push(`body: JSON.stringify(${jsLiteral(json, 1)})`)
  else if (data !== null) options.push(`body: ${jsString(data)}`)
  if (timeout !== null) options.push(`signal: AbortSignal.timeout(${Math.round(timeout * 1000)})`)
  const second =
    options.length === 0 ? '' : `, {\n${options.map((option) => `  ${option},\n`).join('')}}`
  lines.push(
    `const response = await fetch(${jsString(url)}${second})`,
    '',
    'console.log(await response.text())',
  )
  return comments(notes, '//') + lines.join('\n')
}

// ── Python ──────────────────────────────────────────────────────────────────

// JSON's string escapes are also Python's.
const pyString = (text) => JSON.stringify(text)

function pyLiteral(value, level) {
  if (typeof value === 'string') return pyString(value)
  if (value === null) return 'None'
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (!isObject(value)) return String(value)
  const pad = '    '.repeat(level + 1)
  const items = Array.isArray(value)
    ? value.map((item) => pyLiteral(item, level + 1))
    : Object.entries(value).map(([key, item]) => `${pyString(key)}: ${pyLiteral(item, level + 1)}`)
  if (items.length === 0) return Array.isArray(value) ? '[]' : '{}'
  if (inline(value, items)) return `[${items.join(', ')}]`
  const [open, close] = Array.isArray(value) ? '[]' : '{}'
  return `${open}\n${items.map((item) => `${pad}${item},\n`).join('')}${'    '.repeat(level)}${close}`
}

const REQUESTS_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options']

/** The request as Python that uses the Requests library. */
export function toPython(request) {
  const { url, method, headers, data, form, auth, insecure, timeout } = request
  const lines = ['import requests', '']
  const call = [pyString(url)]
  if (headers.length > 0) {
    lines.push(`headers = ${pyLiteral(Object.fromEntries(headers), 0)}`)
    call.push('headers=headers')
  }
  const json = jsonBody(request)
  if (form) {
    // Requests sends multipart only through `files`; a plain field is a file without a name.
    const fields = form.map((field) =>
      'file' in field
        ? `    ${pyString(field.name)}: open(${pyString(field.file)}, "rb"),\n`
        : `    ${pyString(field.name)}: (None, ${pyString(field.value)}),\n`,
    )
    lines.push(`files = {\n${fields.join('')}}`)
    call.push('files=files')
  } else if (json !== undefined) {
    lines.push(`json_data = ${pyLiteral(json, 0)}`)
    call.push('json=json_data')
  } else if (data !== null) {
    // Text outside Latin-1 has to be sent as bytes.
    const bytes = /[^\0-\u{ff}]/u.test(data) ? '.encode("utf-8")' : ''
    lines.push(`data = ${pyString(data)}${bytes}`)
    call.push('data=data')
  }
  if (auth) call.push(`auth=(${pyString(auth.user)}, ${pyString(auth.password)})`)
  if (timeout !== null) call.push(`timeout=${timeout}`)
  if (insecure) call.push('verify=False')
  if (lines.length > 2) lines.push('')
  const known = REQUESTS_METHODS.includes(method.toLowerCase())
  const name = known ? `requests.${method.toLowerCase()}` : 'requests.request'
  if (!known) call.unshift(pyString(method))
  lines.push(
    call.length === 1
      ? `response = ${name}(${call[0]})`
      : `response = ${name}(\n${call.map((part) => `    ${part},\n`).join('')})`,
    'print(response.text)',
  )
  return comments(request.notes, '#') + lines.join('\n')
}

// ── Go ──────────────────────────────────────────────────────────────────────

// A raw string where that is possible; otherwise an interpreted one, whose escapes JSON shares.
const goString = (text) => JSON.stringify(text)
const goBody = (text) =>
  /^[^`\r\0]*$/.test(text) && /["\\\n]/.test(text) ? `\`${text}\`` : goString(text)

const CHECK = ['\tif err != nil {', '\t\tlog.Fatal(err)', '\t}']

/** The request as a Go program that uses net/http. */
export function toGo(request) {
  const { url, method, headers, data, form, auth, insecure, timeout } = request
  const imports = new Set(['fmt', 'io', 'log', 'net/http'])
  const main = []
  let body = 'nil'
  let helper = ''
  if (form) {
    imports.add('bytes').add('mime/multipart')
    main.push('\tbody := &bytes.Buffer{}', '\twriter := multipart.NewWriter(body)')
    for (const field of form) {
      if ('file' in field) {
        main.push(`\taddFile(writer, ${goString(field.name)}, ${goString(field.file)})`)
      } else main.push(`\twriter.WriteField(${goString(field.name)}, ${goString(field.value)})`)
    }
    main.push('\twriter.Close()', '')
    body = 'body'
    if (form.some((field) => 'file' in field)) {
      imports.add('os').add('path/filepath')
      helper = [
        '',
        '',
        '// addFile adds the file at path to the form as the field with the given name.',
        'func addFile(writer *multipart.Writer, name, path string) {',
        '\tfile, err := os.Open(path)',
        ...CHECK,
        '\tdefer file.Close()',
        '\tpart, err := writer.CreateFormFile(name, filepath.Base(path))',
        ...CHECK,
        '\tif _, err := io.Copy(part, file); err != nil {',
        '\t\tlog.Fatal(err)',
        '\t}',
        '}',
      ].join('\n')
    }
  } else if (data !== null) {
    imports.add('strings')
    main.push(`\tbody := strings.NewReader(${goBody(data)})`)
    body = 'body'
  }
  main.push(
    `\treq, err := http.NewRequest(${goString(method)}, ${goString(url)}, ${body})`,
    ...CHECK,
  )
  for (const [name, value] of headers) {
    // Go takes the Host header from the request itself, not from the header list.
    if (name.toLowerCase() === 'host') main.push(`\treq.Host = ${goString(value)}`)
    else main.push(`\treq.Header.Set(${goString(name)}, ${goString(value)})`)
  }
  if (form) main.push('\treq.Header.Set("Content-Type", writer.FormDataContentType())')
  if (auth) main.push(`\treq.SetBasicAuth(${goString(auth.user)}, ${goString(auth.password)})`)
  main.push('')
  let client = 'http.DefaultClient'
  if (insecure || timeout !== null) {
    client = 'client'
    main.push('\tclient := &http.Client{')
    if (timeout !== null) {
      imports.add('time')
      const whole = Number.isInteger(timeout)
      main.push(
        `\t\tTimeout: ${whole ? timeout : Math.round(timeout * 1000)} * time.${whole ? 'Second' : 'Millisecond'},`,
      )
    }
    if (insecure) {
      imports.add('crypto/tls')
      main.push(
        '\t\tTransport: &http.Transport{',
        '\t\t\tTLSClientConfig: &tls.Config{InsecureSkipVerify: true},',
        '\t\t},',
      )
    }
    main.push('\t}')
  }
  main.push(
    `\tresp, err := ${client}.Do(req)`,
    ...CHECK,
    '\tdefer resp.Body.Close()',
    '',
    '\ttext, err := io.ReadAll(resp.Body)',
    ...CHECK,
    '\tfmt.Println(string(text))',
  )
  const list = [...imports].sort().map((name) => `\t"${name}"\n`)
  return `${comments(request.notes, '//')}package main\n\nimport (\n${list.join('')})\n\nfunc main() {\n${main.join('\n')}\n}${helper}`
}
