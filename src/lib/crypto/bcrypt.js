// Bcrypt password hashes, through the bcryptjs library.
import bcrypt from 'bcryptjs'
import { utf8 } from '#lib/binary/bytes.js'
import { ToolError } from '#toolkit/tool-error.js'

// $2a$, $2b$ or $2y$, a two-digit cost, then 22 characters of salt and 31 of hash.
const HASH = /^\$2[aby]\$(\d\d)\$[./A-Za-z0-9]{53}$/

/** Bcrypt reads at most 72 bytes of a password; longer ones are refused, not cut. */
function checkPassword(password) {
  const { length } = utf8(password)
  if (length > 72) {
    throw new ToolError(
      `Bcrypt only reads the first 72 bytes of a password; this one has ${length}. Shorten it, or hash it first.`,
    )
  }
}

/** Hashes a password with a fresh 16-byte salt from `random`. Cost 10 means 2^10 rounds. */
export async function bcryptHash(password, cost, random) {
  checkPassword(password)
  const salt = `$2b$${String(cost).padStart(2, '0')}$${bcrypt.encodeBase64(random.bytes(16), 16)}`
  return bcrypt.hash(password, salt)
}

/** The parts of a bcrypt hash, or a ToolError when the text is not one. */
export function readBcryptHash(text) {
  const hash = text.trim()
  const match = HASH.exec(hash)
  if (!match) {
    throw new ToolError(
      'This is not a bcrypt hash. One looks like $2b$10$ followed by 53 letters, digits, dots and slashes.',
    )
  }
  const cost = Number(match[1])
  if (cost < 4 || cost > 31)
    throw new ToolError(`A bcrypt cost is from 4 to 31; this hash says ${cost}.`)
  return { hash, version: hash.slice(1, 3), cost }
}

/** Whether the password gives this hash. */
export async function bcryptVerify(password, text) {
  const { hash, version, cost } = readBcryptHash(text)
  checkPassword(password)
  return { match: await bcrypt.compare(password, hash), version, cost }
}
