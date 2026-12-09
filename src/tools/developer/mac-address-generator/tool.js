import { MAC_CASE_FIELD, MAC_STYLE_FIELD, formatMac, macDigits } from '#lib/net/mac.js'
import { ToolError } from '#toolkit/tool-error.js'

export const outputLabel = 'MAC addresses'

export const options = [
  { id: 'count', type: 'number', label: 'How many', default: 5, min: 1, max: 1000, integer: true },
  {
    id: 'kind',
    type: 'select',
    label: 'Kind',
    data: [
      { value: 'local', label: 'Locally administered (for virtual machines and tests)' },
      { value: 'any', label: 'Any unicast address' },
    ],
    default: 'local',
  },
  {
    id: 'prefix',
    type: 'text',
    label: 'Start with (optional)',
    default: '',
    placeholder: '00:1A:2B',
  },
  MAC_STYLE_FIELD,
  MAC_CASE_FIELD,
]

export function generate({ count, kind, prefix, style, uppercase }, random) {
  const start = prefix.trim() === '' ? '' : macDigits(prefix)
  if (start === null || start.length > 10 || start.length % 2 !== 0) {
    throw new ToolError(
      'Write the start as one to five pairs of hex digits, such as 00:1A:2B. Leave it empty for none.',
    )
  }
  const fixed = (start.match(/../g) ?? []).map((pair) => parseInt(pair, 16))
  return Array.from({ length: count }, () => {
    const bytes = [...random.bytes(6)]
    if (fixed.length === 0) {
      // The lowest bit of the first byte marks a group address; the next one, a
      // locally administered address, which no manufacturer has given out.
      bytes[0] &= 0xfe
      bytes[0] = kind === 'local' ? bytes[0] | 0x02 : bytes[0] & 0xfd
    }
    return formatMac([...fixed, ...bytes.slice(fixed.length)], { style, uppercase })
  }).join('\n')
}

export const examples = [
  {
    options: { count: 3 },
    seed: 1,
    output: '72:f0:fd:39:60:70\nb2:a9:bf:80:ed:53\n1e:5e:e7:fc:d5:ec',
    pattern: /^([0-9a-f][26ae](:[0-9a-f]{2}){5}(\n|$)){3}$/,
  },
  {
    options: { count: 2, kind: 'any', style: 'hyphens', uppercase: true },
    seed: 2,
    output: '78-80-72-B4-6D-47\n70-7A-A3-65-C0-2C',
    pattern: /^([0-9A-F][048C](-[0-9A-F]{2}){5}(\n|$)){2}$/,
  },
  {
    options: { count: 2, prefix: '00:1A:2B', style: 'dots' },
    seed: 3,
    output: '001a.2be0.13a3\n001a.2b32.8345',
    pattern: /^(001a\.2b[0-9a-f]{2}\.[0-9a-f]{4}(\n|$)){2}$/,
  },
  {
    options: { count: 1, prefix: '02-00-00-00-00', style: 'none' },
    seed: 4,
    output: '0200000000dc',
    pattern: /^0200000000[0-9a-f]{2}$/,
  },
]

export const invalid = [
  { options: { prefix: '001A2' } },
  { options: { prefix: '00:1A:2B:3C:4D:5E' } },
  { options: { prefix: 'zz' } },
]
