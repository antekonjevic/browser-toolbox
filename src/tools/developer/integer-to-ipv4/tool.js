import { formatV4, readNumber } from '#lib/net/cidr.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'Integers'
export const outputLabel = 'IPv4 addresses'

export const run = (input) => eachLine(input, (line) => formatV4(readNumber(line, 4)))

export const examples = [
  { input: '3221225985', output: '192.0.2.1' },
  { input: '0\n2130706433\n\n4294967295', output: '0.0.0.0\n127.0.0.1\n\n255.255.255.255' },
  {
    input: '0x0a000001\n0b11000000101010000000000100000001\n3,232,235,777',
    output: '10.0.0.1\n192.168.1.1\n192.168.1.1',
  },
]

export const invalid = ['4294967296', '-1', '10.0.0.1', '1\ntwo']
