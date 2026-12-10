import { identifyHash } from '#lib/crypto/hash-shapes.js'
import { eachLine } from '#lib/text/lines.js'

export const inputLabel = 'Hashes, one per line'
export const outputLabel = 'Probably'

export const run = (input) => eachLine(input, (line) => identifyHash(line))

export const examples = [
  {
    input: '5d41402abc4b2a76b9719d911017c592',
    output: 'MD5 most likely; also NTLM, MD4 or RIPEMD-128 (32 hex digits, 128 bits)',
  },
  {
    input:
      'aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d\n2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824\n\n$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW\n$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHQ$RdescudvJCsgt3ub+b+dWRWJTmaaJObG\nXUFAKrxLKna5cZ2REBfFkg==\n5D41402ABC4B2A76B9719D911017C592\n3610a686\nhello world\nabc123\nsha1$salt$a94a8fe5ccb19ba61c4c0873d391e987982fbbd3\neyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln',
    output:
      'SHA-1 most likely; also RIPEMD-160 (40 hex digits, 160 bits)\nSHA-256 most likely; also SHA3-256, BLAKE2s or BLAKE3 (64 hex digits, 256 bits)\n\nbcrypt, cost 12\nArgon2id\nMD5 written in Base64 (24 characters)\nMD5 most likely; also NTLM, MD4, RIPEMD-128 or LM (32 hex digits, 128 bits)\nCRC-32 most likely; also Adler-32, FNV-1 (32 bits) or xxHash32 (8 hex digits, 32 bits)\nNo known hash has this shape (11 characters)\nNo known hash has this shape (6 hex digits)\nSalted SHA1 (old Django)\nNot a hash: this looks like a JSON Web Token (JWT)',
  },
]
