import { bcryptHash } from '#lib/crypto/bcrypt.js'
import { onlyLatest } from '#toolkit/latest.js'

export const inputLabel = 'Password'
export const outputLabel = 'Bcrypt hash'

export const options = [
  {
    id: 'cost',
    type: 'number',
    label: 'Cost (rounds)',
    default: 10,
    min: 4,
    max: 14,
    integer: true,
  },
]

// Every hash has a new random salt: the button makes another hash of the same password.
export const again = 'Hash again'

// A hash takes a while by design, and typing starts a run for every keystroke.
export const run = onlyLatest((input, { cost }, random) => bcryptHash(input, cost, random))

export const examples = [
  {
    input: 'correct horse battery staple',
    options: { cost: 10 },
    seed: 1,
    output: '$2b$10$atB7MU/uqIk9eMzRFj5l9.wlQ6Po.AoazMzDJlYtcygARTVzDCWOK',
    pattern: /^\$2b\$10\$[./A-Za-z0-9]{53}$/,
  },
  {
    input: 'hunter2',
    options: { cost: 4 },
    seed: 2,
    output: '$2b$04$cW/wrEzFa1ohXa.qQmDhAep639bdpe9gvWUap6IQboOuuRgwPXyw.',
  },
]

export const invalid = ['x'.repeat(73)]
