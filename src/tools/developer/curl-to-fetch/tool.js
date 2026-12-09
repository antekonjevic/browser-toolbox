import { toFetch } from '#lib/codegen/http-request.js'
import { parseCurl } from '#lib/net/curl.js'

export const inputLabel = 'curl command'
export const outputLabel = 'JavaScript'

export const run = (input) => toFetch(parseCurl(input))

export const examples = [
  {
    input:
      'curl -X POST https://api.example.com/users \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer TOKEN" \\\n  -d \'{"name": "Ada", "roles": ["admin"], "active": true}\'',
    output:
      "const response = await fetch('https://api.example.com/users', {\n  method: 'POST',\n  headers: {\n    'Content-Type': 'application/json',\n    Authorization: 'Bearer TOKEN',\n  },\n  body: JSON.stringify({\n    name: 'Ada',\n    roles: ['admin'],\n    active: true,\n  }),\n})\n\nconsole.log(await response.text())",
  },
  {
    input: 'curl https://example.com',
    output:
      "const response = await fetch('https://example.com')\n\nconsole.log(await response.text())",
  },
  {
    input:
      '$ curl -sSL -u ada:s3cret -m 10 -k -A "my-app/1.0" -e https://example.com/ -b "session=abc" -r 0-99 "https://api.example.com/items?page=2"',
    output:
      "// fetch cannot skip certificate checks, as curl does with --insecure.\nconst response = await fetch('https://api.example.com/items?page=2', {\n  headers: {\n    'User-Agent': 'my-app/1.0',\n    Referer: 'https://example.com/',\n    Cookie: 'session=abc',\n    Range: 'bytes=0-99',\n    Authorization: 'Basic ' + btoa('ada:s3cret'),\n  },\n  signal: AbortSignal.timeout(10000),\n})\n\nconsole.log(await response.text())",
  },
  {
    input:
      'curl -F "name=Ada Lovelace" -F "photo=@me.jpg;type=image/jpeg" --form-string "note=@not a file" https://example.com/upload',
    output:
      "const form = new FormData()\nform.append('name', 'Ada Lovelace')\nform.append('photo', file) // a File or Blob with the contents of me.jpg\nform.append('note', '@not a file')\n\nconst response = await fetch('https://example.com/upload', {\n  method: 'POST',\n  body: form,\n})\n\nconsole.log(await response.text())",
  },
  {
    input:
      'curl -G https://example.com/search?x=1 --data-urlencode "q=café au lait" -d page=2 --max-time 2.5 -H "Host: internal.example" -H "X-Empty;" -H "Accept:"',
    output:
      "const response = await fetch('https://example.com/search?x=1&q=caf%C3%A9+au+lait&page=2', {\n  headers: {\n    Host: 'internal.example',\n    'X-Empty': '',\n  },\n  signal: AbortSignal.timeout(2500),\n})\n\nconsole.log(await response.text())",
  },
  {
    input:
      'sudo curl -XPUT example.com/a --json \'{"it\'\\\'\'s": null, "n": [1, 2.5, {}], "e": [], "key with space": "q\\"q"}\' --oauth2-bearer abc',
    output:
      "const response = await fetch('http://example.com/a', {\n  method: 'PUT',\n  headers: {\n    Authorization: 'Bearer abc',\n    'Content-Type': 'application/json',\n    Accept: 'application/json',\n  },\n  body: JSON.stringify({\n    'it\\'s': null,\n    n: [\n      1,\n      2.5,\n      {},\n    ],\n    e: [],\n    'key with space': 'q\"q',\n  }),\n})\n\nconsole.log(await response.text())",
  },
  {
    input:
      'curl --request DELETE --url https://example.com/a -d @body.json --data-raw @literal --data-urlencode "=x&y" --data-urlencode name@file.txt --data-urlencode @f --data-urlencode plain -H "content-type: text/plain" -u ada -b cookies.txt -x proxy:8080 --frobnicate -Qz -o out.txt -m 0 https://example.com/second',
    output:
      "// The body comes from the file body.json: put its contents in its place.\n// Part of the body comes from the file file.txt: put its contents, URL-encoded, in its place.\n// Part of the body comes from the file f: put its contents, URL-encoded, in its place.\n// Cookies were read from the file cookies.txt.\n// -x proxy:8080 is not carried over.\n// --frobnicate is not an option this tool knows; it was left out.\n// -Q is not an option this tool knows; it was left out.\n// -z is not an option this tool knows; it was left out.\n// Only the first of the 2 addresses is used; curl would fetch them all.\nconst response = await fetch('https://example.com/a', {\n  method: 'DELETE',\n  headers: {\n    'content-type': 'text/plain',\n    Authorization: 'Basic ' + btoa('ada:'),\n  },\n  body: '<contents of body.json>&@literal&x%26y&name=<contents of file.txt>&<contents of f>&plain',\n})\n\nconsole.log(await response.text())",
  },
  {
    input: 'curl -I https://example.com',
    output:
      "const response = await fetch('https://example.com', {\n  method: 'HEAD',\n})\n\nconsole.log(await response.text())",
  },
  {
    input:
      'curl -X PURGE https://example.com/cache -d \'plain `tick` “text”\' -H "Content-Type: application/json"',
    output:
      "const response = await fetch('https://example.com/cache', {\n  method: 'PURGE',\n  headers: {\n    'Content-Type': 'application/json',\n  },\n  body: 'plain `tick` “text”',\n})\n\nconsole.log(await response.text())",
  },
  {
    input: 'FOO=1 /usr/bin/curl -d a=1 -F b=2 https://example.com -- https://example.org',
    output:
      "// Only the first of the 2 addresses is used; curl would fetch them all.\n// The command has both form fields (-F) and data (-d); curl refuses that. The data was left out.\nconst form = new FormData()\nform.append('b', '2')\n\nconst response = await fetch('https://example.com', {\n  method: 'POST',\n  body: form,\n})\n\nconsole.log(await response.text())",
  },
]

export const invalid = [
  'wget https://example.com',
  'curl -s',
  'curl "https://example.com',
  'ls; echo curl',
]
