import { formatNetwork } from '#lib/net/cidr.js'

export const outputLabel = 'Unique local prefix'

export const options = [
  {
    id: 'subnets',
    type: 'number',
    label: 'Subnets (/64) to list',
    default: 4,
    min: 0,
    max: 256,
    integer: true,
  },
]

/**
 * A /48 for a private network (RFC 4193): fd, then a 40-bit Global ID that is
 * random, so that two networks that meet later almost never clash.
 */
export function generate({ subnets }, random) {
  const globalId = random.bytes(5).reduce((sum, byte) => (sum << 8n) | BigInt(byte), 0n)
  const prefix = (0xfdn << 120n) | (globalId << 80n)
  const lines = [formatNetwork(6, prefix, 48)]
  if (subnets > 0) lines.push('', `First ${subnets === 1 ? 'subnet' : `${subnets} subnets`}:`)
  for (let id = 0n; id < BigInt(subnets); id++)
    lines.push(formatNetwork(6, prefix | (id << 64n), 64))
  return lines.join('\n')
}

export const examples = [
  {
    options: {},
    seed: 1,
    output:
      'fd72:f0fd:3960::/48\n\nFirst 4 subnets:\nfd72:f0fd:3960::/64\nfd72:f0fd:3960:1::/64\nfd72:f0fd:3960:2::/64\nfd72:f0fd:3960:3::/64',
    pattern: /^fd[0-9a-f:]+::\/48\n\nFirst 4 subnets:\n(fd[0-9a-f:]+\/64(\n|$)){4}$/,
  },
  {
    options: { subnets: 0 },
    seed: 2,
    output: 'fd79:8072:b46d::/48',
    pattern: /^fd[0-9a-f:]+::\/48$/,
  },
  {
    options: { subnets: 1 },
    seed: 3,
    output: 'fd26:35f8:e013::/48\n\nFirst subnet:\nfd26:35f8:e013::/64',
    pattern: /^fd[0-9a-f:]+::\/48\n\nFirst subnet:\nfd[0-9a-f:]+\/64$/,
  },
]
