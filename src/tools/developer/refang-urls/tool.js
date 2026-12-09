import { refang } from '#lib/net/defang.js'

export const inputLabel = 'Defanged text'
export const outputLabel = 'Refanged'

export const run = (input) => refang(input)

export const examples = [
  {
    input: 'hxxp://malware[.]example[.]com/payload.exe was served from 192[.]0[.]2[.]44',
    output: 'http://malware.example.com/payload.exe was served from 192.0.2.44',
  },
  {
    input:
      'hXXps[:]//login(.)example[dot]org/a\nHXXP[://]cdn{.}example\\.org\nfxp://files[.]example[.]org\nbilling[at]pay[.]example[.]net and x(@)y(dot)z\n2001[:]db8[:][:]1',
    output:
      'https://login.example.org/a\nHTTP://cdn.example.org\nftp://files.example.org\nbilling@pay.example.net and x@y.z\n2001:db8::1',
  },
]
