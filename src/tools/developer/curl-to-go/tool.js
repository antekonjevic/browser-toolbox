import { toGo } from '#lib/codegen/http-request.js'
import { parseCurl } from '#lib/net/curl.js'

export const inputLabel = 'curl command'
export const outputLabel = 'Go'

export const run = (input) => toGo(parseCurl(input))

export const examples = [
  {
    input:
      'curl -X POST https://api.example.com/users \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer TOKEN" \\\n  -d \'{"name": "Ada", "roles": ["admin"], "active": true}\'',
    output:
      'package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"log"\n\t"net/http"\n\t"strings"\n)\n\nfunc main() {\n\tbody := strings.NewReader(`{"name": "Ada", "roles": ["admin"], "active": true}`)\n\treq, err := http.NewRequest("POST", "https://api.example.com/users", body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\treq.Header.Set("Content-Type", "application/json")\n\treq.Header.Set("Authorization", "Bearer TOKEN")\n\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer resp.Body.Close()\n\n\ttext, err := io.ReadAll(resp.Body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tfmt.Println(string(text))\n}',
  },
  {
    input: 'curl https://example.com',
    output:
      'package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"log"\n\t"net/http"\n)\n\nfunc main() {\n\treq, err := http.NewRequest("GET", "https://example.com", nil)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer resp.Body.Close()\n\n\ttext, err := io.ReadAll(resp.Body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tfmt.Println(string(text))\n}',
  },
  {
    input:
      '$ curl -sSL -u ada:s3cret -m 10 -k -A "my-app/1.0" -e https://example.com/ -b "session=abc" -r 0-99 "https://api.example.com/items?page=2"',
    output:
      'package main\n\nimport (\n\t"crypto/tls"\n\t"fmt"\n\t"io"\n\t"log"\n\t"net/http"\n\t"time"\n)\n\nfunc main() {\n\treq, err := http.NewRequest("GET", "https://api.example.com/items?page=2", nil)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\treq.Header.Set("User-Agent", "my-app/1.0")\n\treq.Header.Set("Referer", "https://example.com/")\n\treq.Header.Set("Cookie", "session=abc")\n\treq.Header.Set("Range", "bytes=0-99")\n\treq.SetBasicAuth("ada", "s3cret")\n\n\tclient := &http.Client{\n\t\tTimeout: 10 * time.Second,\n\t\tTransport: &http.Transport{\n\t\t\tTLSClientConfig: &tls.Config{InsecureSkipVerify: true},\n\t\t},\n\t}\n\tresp, err := client.Do(req)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer resp.Body.Close()\n\n\ttext, err := io.ReadAll(resp.Body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tfmt.Println(string(text))\n}',
  },
  {
    input:
      'curl -F "name=Ada Lovelace" -F "photo=@me.jpg;type=image/jpeg" --form-string "note=@not a file" https://example.com/upload',
    output:
      'package main\n\nimport (\n\t"bytes"\n\t"fmt"\n\t"io"\n\t"log"\n\t"mime/multipart"\n\t"net/http"\n\t"os"\n\t"path/filepath"\n)\n\nfunc main() {\n\tbody := &bytes.Buffer{}\n\twriter := multipart.NewWriter(body)\n\twriter.WriteField("name", "Ada Lovelace")\n\taddFile(writer, "photo", "me.jpg")\n\twriter.WriteField("note", "@not a file")\n\twriter.Close()\n\n\treq, err := http.NewRequest("POST", "https://example.com/upload", body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\treq.Header.Set("Content-Type", writer.FormDataContentType())\n\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer resp.Body.Close()\n\n\ttext, err := io.ReadAll(resp.Body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tfmt.Println(string(text))\n}\n\n// addFile adds the file at path to the form as the field with the given name.\nfunc addFile(writer *multipart.Writer, name, path string) {\n\tfile, err := os.Open(path)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer file.Close()\n\tpart, err := writer.CreateFormFile(name, filepath.Base(path))\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tif _, err := io.Copy(part, file); err != nil {\n\t\tlog.Fatal(err)\n\t}\n}',
  },
  {
    input:
      'curl -G https://example.com/search?x=1 --data-urlencode "q=café au lait" -d page=2 --max-time 2.5 -H "Host: internal.example" -H "X-Empty;" -H "Accept:"',
    output:
      'package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"log"\n\t"net/http"\n\t"time"\n)\n\nfunc main() {\n\treq, err := http.NewRequest("GET", "https://example.com/search?x=1&q=caf%C3%A9+au+lait&page=2", nil)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\treq.Host = "internal.example"\n\treq.Header.Set("X-Empty", "")\n\n\tclient := &http.Client{\n\t\tTimeout: 2500 * time.Millisecond,\n\t}\n\tresp, err := client.Do(req)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer resp.Body.Close()\n\n\ttext, err := io.ReadAll(resp.Body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tfmt.Println(string(text))\n}',
  },
  {
    input:
      'sudo curl -XPUT example.com/a --json \'{"it\'\\\'\'s": null, "n": [1, 2.5, {}], "e": [], "key with space": "q\\"q"}\' --oauth2-bearer abc',
    output:
      'package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"log"\n\t"net/http"\n\t"strings"\n)\n\nfunc main() {\n\tbody := strings.NewReader(`{"it\'s": null, "n": [1, 2.5, {}], "e": [], "key with space": "q\\"q"}`)\n\treq, err := http.NewRequest("PUT", "http://example.com/a", body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\treq.Header.Set("Authorization", "Bearer abc")\n\treq.Header.Set("Content-Type", "application/json")\n\treq.Header.Set("Accept", "application/json")\n\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer resp.Body.Close()\n\n\ttext, err := io.ReadAll(resp.Body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tfmt.Println(string(text))\n}',
  },
  {
    input:
      'curl --request DELETE --url https://example.com/a -d @body.json --data-raw @literal --data-urlencode "=x&y" --data-urlencode name@file.txt --data-urlencode @f --data-urlencode plain -H "content-type: text/plain" -u ada -b cookies.txt -x proxy:8080 --frobnicate -Qz -o out.txt -m 0 https://example.com/second',
    output:
      '// The body comes from the file body.json: put its contents in its place.\n// Part of the body comes from the file file.txt: put its contents, URL-encoded, in its place.\n// Part of the body comes from the file f: put its contents, URL-encoded, in its place.\n// Cookies were read from the file cookies.txt.\n// -x proxy:8080 is not carried over.\n// --frobnicate is not an option this tool knows; it was left out.\n// -Q is not an option this tool knows; it was left out.\n// -z is not an option this tool knows; it was left out.\n// Only the first of the 2 addresses is used; curl would fetch them all.\npackage main\n\nimport (\n\t"fmt"\n\t"io"\n\t"log"\n\t"net/http"\n\t"strings"\n)\n\nfunc main() {\n\tbody := strings.NewReader("<contents of body.json>&@literal&x%26y&name=<contents of file.txt>&<contents of f>&plain")\n\treq, err := http.NewRequest("DELETE", "https://example.com/a", body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\treq.Header.Set("content-type", "text/plain")\n\treq.SetBasicAuth("ada", "")\n\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer resp.Body.Close()\n\n\ttext, err := io.ReadAll(resp.Body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tfmt.Println(string(text))\n}',
  },
  {
    input: 'curl -I https://example.com',
    output:
      'package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"log"\n\t"net/http"\n)\n\nfunc main() {\n\treq, err := http.NewRequest("HEAD", "https://example.com", nil)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer resp.Body.Close()\n\n\ttext, err := io.ReadAll(resp.Body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tfmt.Println(string(text))\n}',
  },
  {
    input:
      'curl -X PURGE https://example.com/cache -d \'plain `tick` “text”\' -H "Content-Type: application/json"',
    output:
      'package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"log"\n\t"net/http"\n\t"strings"\n)\n\nfunc main() {\n\tbody := strings.NewReader("plain `tick` “text”")\n\treq, err := http.NewRequest("PURGE", "https://example.com/cache", body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\treq.Header.Set("Content-Type", "application/json")\n\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer resp.Body.Close()\n\n\ttext, err := io.ReadAll(resp.Body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tfmt.Println(string(text))\n}',
  },
  {
    input: 'FOO=1 /usr/bin/curl -d a=1 -F b=2 https://example.com -- https://example.org',
    output:
      '// Only the first of the 2 addresses is used; curl would fetch them all.\n// The command has both form fields (-F) and data (-d); curl refuses that. The data was left out.\npackage main\n\nimport (\n\t"bytes"\n\t"fmt"\n\t"io"\n\t"log"\n\t"mime/multipart"\n\t"net/http"\n)\n\nfunc main() {\n\tbody := &bytes.Buffer{}\n\twriter := multipart.NewWriter(body)\n\twriter.WriteField("b", "2")\n\twriter.Close()\n\n\treq, err := http.NewRequest("POST", "https://example.com", body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\treq.Header.Set("Content-Type", writer.FormDataContentType())\n\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tdefer resp.Body.Close()\n\n\ttext, err := io.ReadAll(resp.Body)\n\tif err != nil {\n\t\tlog.Fatal(err)\n\t}\n\tfmt.Println(string(text))\n}',
  },
]

export const invalid = [
  'wget https://example.com',
  'curl -s',
  'curl "https://example.com',
  'ls; echo curl',
]
