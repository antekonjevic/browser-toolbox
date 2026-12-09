import { formatNetwork, rangeToNetworks, readRange } from '#lib/net/cidr.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'IP ranges'
export const outputLabel = 'CIDR blocks'

export const run = (input) =>
  eachLine(input, (line) => {
    const { version, first, last } = readRange(line)
    return rangeToNetworks(version, first, last)
      .map(({ value, prefix }) => formatNetwork(version, value, prefix))
      .join('\n')
  })

export const examples = [
  { input: '192.168.0.0 - 192.168.0.255', output: '192.168.0.0/24' },
  {
    input: '192.168.0.1 - 192.168.0.20',
    output:
      '192.168.0.1/32\n192.168.0.2/31\n192.168.0.4/30\n192.168.0.8/29\n192.168.0.16/30\n192.168.0.20/32',
  },
  {
    input: '10.0.0.0 to 10.0.3.255\n172.16.5.4-172.16.5.7\n192.0.2.7',
    output: '10.0.0.0/22\n172.16.5.4/30\n192.0.2.7/32',
  },
  { input: '2001:db8:: - 2001:db8:0:1:ffff:ffff:ffff:ffff', output: '2001:db8::/63' },
  { input: '0.0.0.0 - 255.255.255.255\n10.1.2.3 255.255.0.0', output: '0.0.0.0/0\n10.1.0.0/16' },
]

export const invalid = [
  '192.168.0.20 - 192.168.0.1',
  '192.168.0.1 - 2001:db8::1',
  '192.168.0.1 - banana',
  'not a range at all',
  '10.0.0.0/33',
]
