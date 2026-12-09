import { randomV4, randomV6 } from '#lib/net/random-ip.js'

export const outputLabel = 'IP addresses'

export const options = [
  {
    id: 'version',
    type: 'segmented',
    label: 'Version',
    data: [
      { value: '4', label: 'IPv4' },
      { value: '6', label: 'IPv6' },
    ],
    default: '4',
  },
  { id: 'count', type: 'number', label: 'How many', default: 5, min: 1, max: 1000, integer: true },
  { id: 'publicOnly', type: 'switch', label: 'Public addresses only', default: true },
]

export function generate({ version, count, publicOnly }, random) {
  const make = version === '6' ? randomV6 : randomV4
  return Array.from({ length: count }, () => make(random, publicOnly)).join('\n')
}

export const examples = [
  {
    options: { version: '4', count: 3 },
    seed: 1,
    output: '114.240.253.57\n96.112.176.169\n191.128.237.83',
    pattern: /^((\d{1,3}\.){3}\d{1,3}(\n|$)){3}/,
  },
  {
    options: { version: '6', count: 2 },
    seed: 1,
    output: '32f0:fd39:6070:b0a9:bf80:ed53:1e5e:e7fc\n35ec:4008:cbd9:a7ab:3e71:eba6:9c06:a2b1',
    pattern: /^([23][0-9a-f:]+(\n|$)){2}/,
  },
  {
    options: { version: '4', count: 1, publicOnly: false },
    seed: 6,
    output: '40.237.157.59',
    pattern: /^(\d{1,3}\.){3}\d{1,3}$/,
  },
]
