import { formatV4, readRange } from '#lib/net/cidr.js'
import { eachLine } from '#lib/text/lines.js'
import { ToolError } from '#toolkit/tool-error.js'

export const inputLabel = 'IPv4 ranges or CIDR blocks'
export const outputLabel = 'IPv4 addresses'

export const options = [
  {
    id: 'hostsOnly',
    type: 'switch',
    label: 'Leave out the network and broadcast addresses',
    default: false,
  },
]

const LIMIT = 65536

export function run(input, { hostsOnly }) {
  let total = 0
  return eachLine(input, (line) => {
    let { first, last } = readRange(line, 4)
    // Only a network has the two addresses that hosts cannot use (RFC 3021 leaves /31 alone).
    if (hostsOnly && line.includes('/') && last - first >= 3n) {
      first += 1n
      last -= 1n
    }
    total += Number(last - first) + 1
    if (total > LIMIT) {
      throw new ToolError(
        `That is more than ${LIMIT.toLocaleString('en-US')} addresses. Choose a smaller range, such as a /16.`,
      )
    }
    const addresses = []
    for (let value = first; value <= last; value++) addresses.push(formatV4(value))
    return addresses.join('\n')
  })
}

export const examples = [
  { input: '192.168.1.0/30', output: '192.168.1.0\n192.168.1.1\n192.168.1.2\n192.168.1.3' },
  {
    input: '192.168.1.0/29',
    options: { hostsOnly: true },
    output: '192.168.1.1\n192.168.1.2\n192.168.1.3\n192.168.1.4\n192.168.1.5\n192.168.1.6',
  },
  {
    input: '10.0.0.254 - 10.0.1.1\n192.0.2.7',
    output: '10.0.0.254\n10.0.0.255\n10.0.1.0\n10.0.1.1\n192.0.2.7',
  },
  {
    input: '10.0.0.0/31\n10.0.0.8-10.0.0.11',
    options: { hostsOnly: true },
    output: '10.0.0.0\n10.0.0.1\n10.0.0.8\n10.0.0.9\n10.0.0.10\n10.0.0.11',
  },
]

export const invalid = ['10.0.0.0/8', '2001:db8::/126', '10.0.0.5 - 10.0.0.1', '10.0.0.0/24\nten']
