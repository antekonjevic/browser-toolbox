import { ToolError } from '#toolkit/tool-error.js'

// [id, name, letter in "u=rwx", how far its three bits are shifted]
export const WHO = [
  ['owner', 'Owner', 'u', 6],
  ['group', 'Group', 'g', 3],
  ['others', 'Others', 'o', 0],
]
// [id, name, letter, bit]
export const RIGHTS = [
  ['read', 'Read', 'r', 4],
  ['write', 'Write', 'w', 2],
  ['execute', 'Execute', 'x', 1],
]
// [id, name, bit, what it does]
export const SPECIAL = [
  [
    'setuid',
    'Set user ID (setuid)',
    0o4000,
    'A program runs as the owner of the file, whoever starts it (setuid).',
  ],
  [
    'setgid',
    'Set group ID (setgid)',
    0o2000,
    'A program runs with the group of the file, and new files in a directory get the group of the directory (setgid).',
  ],
  [
    'sticky',
    'Sticky bit',
    0o1000,
    'In a directory, only the owner of a file may delete or rename it (sticky bit).',
  ],
]

const PROBLEM =
  'Write the mode as a number (755 or 4755), as ls shows it (rwxr-xr-x), or as chmod takes it (u=rwx,go=rx).'

/** rwxr-xr-x, with or without the file type in front, and with s, S, t and T. */
function readListing(text) {
  const match = /^[-dlbcps]?((?:[r-][w-][xsS-]){2}[r-][w-][xtT-])$/.exec(text)
  if (!match) return null
  let mode = 0
  ;[...match[1]].forEach((char, i) => {
    const bit = 1 << (8 - i)
    if ('rwxst'.includes(char)) mode |= bit
    if ('sStT'.includes(char)) mode |= [0o4000, 0o2000, 0o1000][Math.floor(i / 3)]
  })
  return mode
}

/** u=rwx,go=rx: every clause sets the rights of the people it names. */
function readClauses(text) {
  if (!/^[ugoa]*[=+-][rwxst]*(,[ugoa]*[=+-][rwxst]*)*$/.test(text)) return null
  if (/[+-]/.test(text)) {
    throw new ToolError(
      '+ and - change a mode that a file already has, so they have no number of their own. Write the whole mode with =, as in u=rwx,go=rx.',
    )
  }
  let mode = 0
  for (const clause of text.split(',')) {
    const [people, rights] = clause.split('=')
    const who = people === '' || people.includes('a') ? 'ugo' : people
    WHO.forEach(([, , letter, shift], i) => {
      if (!who.includes(letter)) return
      // "=" takes away what these people had before, the special bit too.
      mode &= ~((7 << shift) | SPECIAL[i][2])
      for (const [, , right, bit] of RIGHTS) if (rights.includes(right)) mode |= bit << shift
      if (rights.includes('s') && letter !== 'o') mode |= SPECIAL[i][2]
      if (rights.includes('t') && letter === 'o') mode |= SPECIAL[i][2]
    })
  }
  return mode
}

/** The mode as a number from 0 to 07777, from any way of writing it. */
export function readMode(text) {
  const clean = text.trim().replace(/^chmod\s+/, '')
  if (clean === '') throw new ToolError(PROBLEM)
  if (/^[0-7]{1,4}$/.test(clean)) return parseInt(clean, 8)
  if (/^\d+$/.test(clean)) {
    throw new ToolError(
      'A mode has 3 or 4 digits, each from 0 to 7: read is 4, write is 2 and execute is 1, added up.',
    )
  }
  const mode = readListing(clean) ?? readClauses(clean.replace(/\s+/g, ''))
  if (mode === null) throw new ToolError(PROBLEM)
  return mode
}

const list = (words) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`

/** Every way of writing a mode, and what it allows in words. */
export function describeMode(mode) {
  const special = mode >> 9
  const octal = special
    ? mode.toString(8).padStart(4, '0')
    : (mode & 0o777).toString(8).padStart(3, '0')
  const letters = WHO.map(([, , , shift]) => {
    const bits = (mode >> shift) & 7
    return RIGHTS.filter(([, , , bit]) => bits & bit)
      .map(([, , letter]) => letter)
      .join('')
  })
  const listing = WHO.map(([, , , shift], i) => {
    const bits = (mode >> shift) & 7
    const flagged = mode & [0o4000, 0o2000, 0o1000][i]
    const mark = i === 2 ? 't' : 's'
    const last = flagged ? (bits & 1 ? mark : mark.toUpperCase()) : bits & 1 ? 'x' : '-'
    return `${bits & 4 ? 'r' : '-'}${bits & 2 ? 'w' : '-'}${last}`
  }).join('')
  // People with the same rights share a clause: u=rwx,go=rx.
  const extras = [mode & 0o4000 ? 's' : '', mode & 0o2000 ? 's' : '', mode & 0o1000 ? 't' : '']
  const clauses = []
  WHO.forEach(([, , letter], i) => {
    const rights = letters[i] + extras[i]
    const same = clauses.find((clause) => clause.rights === rights)
    if (same) same.who += letter
    else clauses.push({ who: letter, rights })
  })
  const symbolic = clauses
    .map(({ who, rights }) => `${who === 'ugo' ? 'a' : who}=${rights}`)
    .join(',')
  const words = WHO.map(([, name, , shift]) => {
    const bits = (mode >> shift) & 7
    const can = RIGHTS.filter(([, , , bit]) => bits & bit).map(([, right]) => right.toLowerCase())
    return can.length === 0 ? `${name}: no access.` : `${name}: may ${list(can)}.`
  })
  for (const [, , bit, meaning] of SPECIAL) if (mode & bit) words.push(meaning)
  // A shared directory such as /tmp is open to all on purpose, and has the sticky bit.
  if (mode & 0o002 && !(mode & 0o1000)) {
    words.push('Anyone on the system can change this file: rarely what you want.')
  }
  return {
    octal,
    listing,
    command: `chmod ${octal} FILE`,
    symbolic: `chmod ${symbolic} FILE`,
    words,
  }
}

export const examples = [
  { input: '755', octal: '755', listing: 'rwxr-xr-x', symbolic: 'chmod u=rwx,go=rx FILE' },
  { input: '644', octal: '644', listing: 'rw-r--r--', symbolic: 'chmod u=rw,go=r FILE' },
  { input: '-rw-------', octal: '600', listing: 'rw-------', symbolic: 'chmod u=rw,go= FILE' },
  {
    input: 'u=rwx,g=rx,o=',
    octal: '750',
    listing: 'rwxr-x---',
    symbolic: 'chmod u=rwx,g=rx,o= FILE',
  },
  { input: 'chmod 4755', octal: '4755', listing: 'rwsr-xr-x', symbolic: 'chmod u=rwxs,go=rx FILE' },
  {
    input: 'drwxrwxrwt',
    octal: '1777',
    listing: 'rwxrwxrwt',
    symbolic: 'chmod ug=rwx,o=rwxt FILE',
  },
  {
    input: 'rwSr-Sr-T',
    octal: '7644',
    listing: 'rwSr-Sr-T',
    symbolic: 'chmod u=rws,g=rs,o=rt FILE',
  },
  { input: 'a=r', octal: '444', listing: 'r--r--r--', symbolic: 'chmod a=r FILE' },
  { input: '=rw', octal: '666', listing: 'rw-rw-rw-', symbolic: 'chmod a=rw FILE' },
  {
    input: ' ug = rwx , o = rw , g=rs, o=rt, u=st ',
    octal: '7044',
    listing: '--Sr-Sr-T',
    symbolic: 'chmod u=s,g=rs,o=rt FILE',
  },
  { input: '0', octal: '000', listing: '---------', symbolic: 'chmod a= FILE' },
]

export const invalid = ['', '  ', '888', '12345', 'rwxrwx', 'u+x', 'go-w', 'u=rwz', 'everyone']
