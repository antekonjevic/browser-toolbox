import { toPython } from '#lib/codegen/http-request.js'
import { parseCurl } from '#lib/net/curl.js'

export const inputLabel = 'curl command'
export const outputLabel = 'Python'

export const run = (input) => toPython(parseCurl(input))

export const examples = [
  {
    input:
      'curl -X POST https://api.example.com/users \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer TOKEN" \\\n  -d \'{"name": "Ada", "roles": ["admin"], "active": true}\'',
    output:
      'import requests\n\nheaders = {\n    "Content-Type": "application/json",\n    "Authorization": "Bearer TOKEN",\n}\njson_data = {\n    "name": "Ada",\n    "roles": ["admin"],\n    "active": True,\n}\n\nresponse = requests.post(\n    "https://api.example.com/users",\n    headers=headers,\n    json=json_data,\n)\nprint(response.text)',
  },
  {
    input: 'curl https://example.com',
    output:
      'import requests\n\nresponse = requests.get("https://example.com")\nprint(response.text)',
  },
  {
    input:
      '$ curl -sSL -u ada:s3cret -m 10 -k -A "my-app/1.0" -e https://example.com/ -b "session=abc" -r 0-99 "https://api.example.com/items?page=2"',
    output:
      'import requests\n\nheaders = {\n    "User-Agent": "my-app/1.0",\n    "Referer": "https://example.com/",\n    "Cookie": "session=abc",\n    "Range": "bytes=0-99",\n}\n\nresponse = requests.get(\n    "https://api.example.com/items?page=2",\n    headers=headers,\n    auth=("ada", "s3cret"),\n    timeout=10,\n    verify=False,\n)\nprint(response.text)',
  },
  {
    input:
      'curl -F "name=Ada Lovelace" -F "photo=@me.jpg;type=image/jpeg" --form-string "note=@not a file" https://example.com/upload',
    output:
      'import requests\n\nfiles = {\n    "name": (None, "Ada Lovelace"),\n    "photo": open("me.jpg", "rb"),\n    "note": (None, "@not a file"),\n}\n\nresponse = requests.post(\n    "https://example.com/upload",\n    files=files,\n)\nprint(response.text)',
  },
  {
    input:
      'curl -G https://example.com/search?x=1 --data-urlencode "q=café au lait" -d page=2 --max-time 2.5 -H "Host: internal.example" -H "X-Empty;" -H "Accept:"',
    output:
      'import requests\n\nheaders = {\n    "Host": "internal.example",\n    "X-Empty": "",\n}\n\nresponse = requests.get(\n    "https://example.com/search?x=1&q=caf%C3%A9+au+lait&page=2",\n    headers=headers,\n    timeout=2.5,\n)\nprint(response.text)',
  },
  {
    input:
      'sudo curl -XPUT example.com/a --json \'{"it\'\\\'\'s": null, "n": [1, 2.5, {}], "e": [], "key with space": "q\\"q"}\' --oauth2-bearer abc',
    output:
      'import requests\n\nheaders = {\n    "Authorization": "Bearer abc",\n    "Content-Type": "application/json",\n    "Accept": "application/json",\n}\njson_data = {\n    "it\'s": None,\n    "n": [\n        1,\n        2.5,\n        {},\n    ],\n    "e": [],\n    "key with space": "q\\"q",\n}\n\nresponse = requests.put(\n    "http://example.com/a",\n    headers=headers,\n    json=json_data,\n)\nprint(response.text)',
  },
  {
    input:
      'curl --request DELETE --url https://example.com/a -d @body.json --data-raw @literal --data-urlencode "=x&y" --data-urlencode name@file.txt --data-urlencode @f --data-urlencode plain -H "content-type: text/plain" -u ada -b cookies.txt -x proxy:8080 --frobnicate -Qz -o out.txt -m 0 https://example.com/second',
    output:
      '# The body comes from the file body.json: put its contents in its place.\n# Part of the body comes from the file file.txt: put its contents, URL-encoded, in its place.\n# Part of the body comes from the file f: put its contents, URL-encoded, in its place.\n# Cookies were read from the file cookies.txt.\n# -x proxy:8080 is not carried over.\n# --frobnicate is not an option this tool knows; it was left out.\n# -Q is not an option this tool knows; it was left out.\n# -z is not an option this tool knows; it was left out.\n# Only the first of the 2 addresses is used; curl would fetch them all.\nimport requests\n\nheaders = {\n    "content-type": "text/plain",\n}\ndata = "<contents of body.json>&@literal&x%26y&name=<contents of file.txt>&<contents of f>&plain"\n\nresponse = requests.delete(\n    "https://example.com/a",\n    headers=headers,\n    data=data,\n    auth=("ada", ""),\n)\nprint(response.text)',
  },
  {
    input: 'curl -I https://example.com',
    output:
      'import requests\n\nresponse = requests.head("https://example.com")\nprint(response.text)',
  },
  {
    input:
      'curl -X PURGE https://example.com/cache -d \'plain `tick` “text”\' -H "Content-Type: application/json"',
    output:
      'import requests\n\nheaders = {\n    "Content-Type": "application/json",\n}\ndata = "plain `tick` “text”".encode("utf-8")\n\nresponse = requests.request(\n    "PURGE",\n    "https://example.com/cache",\n    headers=headers,\n    data=data,\n)\nprint(response.text)',
  },
  {
    input: 'FOO=1 /usr/bin/curl -d a=1 -F b=2 https://example.com -- https://example.org',
    output:
      '# Only the first of the 2 addresses is used; curl would fetch them all.\n# The command has both form fields (-F) and data (-d); curl refuses that. The data was left out.\nimport requests\n\nfiles = {\n    "b": (None, "2"),\n}\n\nresponse = requests.post(\n    "https://example.com",\n    files=files,\n)\nprint(response.text)',
  },
]

export const invalid = [
  'wget https://example.com',
  'curl -s',
  'curl "https://example.com',
  'ls; echo curl',
]
