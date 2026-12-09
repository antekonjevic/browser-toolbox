import { MAC_CASE_FIELD, MAC_STYLE_FIELD, formatMac, readMac } from '#lib/net/mac.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'MAC addresses'
export const outputLabel = 'Formatted'

export const options = [MAC_STYLE_FIELD, MAC_CASE_FIELD]

export const run = (input, options) => eachLine(input, (line) => formatMac(readMac(line), options))

export const examples = [
  { input: '00-1A-2B-3C-4D-5E', output: '00:1a:2b:3c:4d:5e' },
  {
    input: '001a.2b3c.4d5e\n001A2B3C4D5E\n\n0:1a:2b:3:4d:5e\n00 1a 2b 3c 4d 5e',
    options: { style: 'hyphens', uppercase: true },
    output: '00-1A-2B-3C-4D-5E\n00-1A-2B-3C-4D-5E\n\n00-1A-2B-03-4D-5E\n00-1A-2B-3C-4D-5E',
  },
  { input: '00:1A:2B:3C:4D:5E', options: { style: 'dots' }, output: '001a.2b3c.4d5e' },
  {
    input: '00:1A:2B:3C:4D:5E',
    options: { style: 'none', uppercase: true },
    output: '001A2B3C4D5E',
  },
]

export const invalid = [
  '00:1A:2B:3C:4D',
  '00:1A:2B:3C:4D:5G',
  '00:1A:2B:3C:4D:5E:6F',
  '001A:2B3C:4D5E',
  'router',
  '00:1A:2B:3C:4D:5E\nxx',
]
