// Guessing how a hash was made from its length, its characters and its prefix.

// Hex digests by number of digits: the most common algorithm first.
const HEX = {
  8: ['CRC-32', 'Adler-32', 'FNV-1 (32 bits)', 'xxHash32'],
  16: ['CRC-64', 'xxHash64', 'FNV-1 (64 bits)', 'an old MySQL password hash'],
  32: ['MD5', 'NTLM', 'MD4', 'RIPEMD-128'],
  40: ['SHA-1', 'RIPEMD-160'],
  56: ['SHA-224', 'SHA3-224'],
  64: ['SHA-256', 'SHA3-256', 'BLAKE2s', 'BLAKE3'],
  96: ['SHA-384', 'SHA3-384'],
  128: ['SHA-512', 'SHA3-512', 'BLAKE2b', 'Whirlpool'],
}

// Password hashes that say what they are. [test, description]
const MARKED = [
  [/^\$2[abxy]\$(\d\d)\$[./A-Za-z0-9]{53}$/, (m) => `bcrypt, cost ${Number(m[1])}`],
  [/^\$argon2(id|i|d)\$/, (m) => `Argon2${m[1]}`],
  [/^\$scrypt\$|^\$7\$/, () => 'scrypt'],
  [/^\$y\$/, () => 'yescrypt'],
  [/^\$6\$/, () => 'SHA-512 crypt (Linux password files)'],
  [/^\$5\$/, () => 'SHA-256 crypt (Linux password files)'],
  [/^\$1\$/, () => 'MD5 crypt'],
  [/^\$apr1\$/, () => 'Apache MD5 (htpasswd)'],
  [/^\$[PH]\$[./A-Za-z0-9]{31}$/, () => 'phpass (WordPress, phpBB)'],
  [/^\$pbkdf2(-sha\d+)?\$/, () => 'PBKDF2 (passlib)'],
  [/^pbkdf2_sha256\$\d+\$/, () => 'PBKDF2 with SHA-256 (Django)'],
  [/^(sha1|md5)\$[^$]*\$[0-9a-f]+$/, (m) => `Salted ${m[1].toUpperCase()} (old Django)`],
  [/^\{SSHA\}/i, () => 'Salted SHA-1 (LDAP)'],
  [/^\{SHA\}/i, () => 'SHA-1 in Base64 (LDAP, htpasswd)'],
  [/^\*[0-9A-F]{40}$/, () => 'MySQL password hash (version 4.1 and later)'],
  [/^0x0100[0-9a-f]{48}$/i, () => 'SQL Server password hash (2005 to 2008)'],
  [/^0x0200[0-9a-f]{136}$/i, () => 'SQL Server password hash (2012 and later)'],
  [/^[\w-]{4,}\.[\w-]{4,}\.[\w-]*$/, () => 'Not a hash: this looks like a JSON Web Token (JWT)'],
  [
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    () => 'Not a hash: this looks like a UUID',
  ],
]

// Digests written in Base64, by their length with padding.
const BASE64 = { 24: 'MD5', 28: 'SHA-1', 44: 'SHA-256', 64: 'SHA-384', 88: 'SHA-512' }

// Every length has at least two candidates.
const list = (names) =>
  `${names[0]} most likely; also ${names.slice(1, -1).join(', ')}${names.length > 2 ? ' or ' : ''}${names.at(-1)}`

/** What a hash probably is, in words. */
export function identifyHash(text) {
  const hash = text.trim()
  for (const [test, describe] of MARKED) {
    const match = test.exec(hash)
    if (match) return describe(match)
  }
  if (/^[0-9a-f]+$/i.test(hash) && HEX[hash.length]) {
    const names = [...HEX[hash.length]]
    // The LM hash of old Windows versions is written in capitals.
    if (hash.length === 32 && hash === hash.toUpperCase() && /[A-F]/.test(hash)) names.push('LM')
    return `${list(names)} (${hash.length} hex digits, ${hash.length * 4} bits)`
  }
  if (/^[A-Za-z0-9+/]+={0,2}$/.test(hash) && BASE64[hash.length]) {
    return `${BASE64[hash.length]} written in Base64 (${hash.length} characters)`
  }
  const kind = /^[0-9a-f]+$/i.test(hash) ? 'hex digits' : 'characters'
  return `No known hash has this shape (${hash.length} ${kind})`
}
