import { defang } from '#lib/net/defang.js'

export const inputLabel = 'Text with addresses'
export const outputLabel = 'Defanged'

export const options = [
  { id: 'colon', type: 'switch', label: 'Write :// as [://]', default: false },
  { id: 'emails', type: 'switch', label: 'Defang email addresses too', default: true },
]

export const run = (input, options) => defang(input, options)

export const examples = [
  {
    input: 'http://malware.example.com/payload.exe was served from 192.0.2.44',
    output: 'hxxp://malware[.]example[.]com/payload.exe was served from 192[.]0[.]2[.]44',
  },
  {
    input:
      'Phishing mail from billing@pay.example.net linked to HTTPS://login.example.org:8443/a.b?c=d.e and ftp://files.example.org.\nNo links: version 1.2 of the report',
    output:
      'Phishing mail from billing[@]pay[.]example[.]net linked to HXXPS://login[.]example[.]org:8443/a.b?c=d.e and fxp://files[.]example[.]org.\nNo links: version 1.2 of the report',
  },
  {
    input: 'https://evil.example.com and admin@evil.example.com',
    options: { colon: true, emails: false },
    output: 'hxxps[://]evil[.]example[.]com and admin@evil.example.com',
  },
]
