import { describe, expect, it } from 'vitest'
import { identifyHash } from './hash-shapes.js'

const hex = (length) => '0123456789abcdef'.repeat(8).slice(0, length)

describe('identifyHash', () => {
  it.each([
    [8, 'CRC-32 most likely; also Adler-32, FNV-1 (32 bits) or xxHash32 (8 hex digits, 32 bits)'],
    [
      16,
      'CRC-64 most likely; also xxHash64, FNV-1 (64 bits) or an old MySQL password hash (16 hex digits, 64 bits)',
    ],
    [32, 'MD5 most likely; also NTLM, MD4 or RIPEMD-128 (32 hex digits, 128 bits)'],
    [40, 'SHA-1 most likely; also RIPEMD-160 (40 hex digits, 160 bits)'],
    [56, 'SHA-224 most likely; also SHA3-224 (56 hex digits, 224 bits)'],
    [64, 'SHA-256 most likely; also SHA3-256, BLAKE2s or BLAKE3 (64 hex digits, 256 bits)'],
    [96, 'SHA-384 most likely; also SHA3-384 (96 hex digits, 384 bits)'],
    [128, 'SHA-512 most likely; also SHA3-512, BLAKE2b or Whirlpool (128 hex digits, 512 bits)'],
  ])('names the candidates for %i hex digits', (length, answer) => {
    expect(identifyHash(hex(length))).toBe(answer)
    expect(identifyHash(`  ${hex(length)}\n`)).toBe(answer)
  })

  it('reads real digests', () => {
    expect(identifyHash('d41d8cd98f00b204e9800998ecf8427e')).toMatch(/^MD5 most likely/)
    expect(identifyHash('da39a3ee5e6b4b0d3255bfef95601890afd80709')).toMatch(/^SHA-1 most likely/)
    expect(
      identifyHash('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'),
    ).toMatch(/^SHA-256 most likely/)
  })

  it('adds LM for 32 digits in capitals', () => {
    expect(identifyHash('AAD3B435B51404EEAAD3B435B51404EE')).toBe(
      'MD5 most likely; also NTLM, MD4, RIPEMD-128 or LM (32 hex digits, 128 bits)',
    )
    // Digits alone say nothing about the case.
    expect(identifyHash('01234567890123456789012345678901')).not.toContain('LM (')
  })

  it.each([
    ['$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', 'bcrypt, cost 12'],
    ['$2y$05$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW', 'bcrypt, cost 5'],
    ['$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHQ$RdescudvJCsgt3ub+b+dWRWJTmaaJObG', 'Argon2id'],
    ['$argon2i$v=19$m=16,t=2,p=1$c2FsdA$abc', 'Argon2i'],
    ['$argon2d$v=19$m=16,t=2,p=1$c2FsdA$abc', 'Argon2d'],
    ['$scrypt$ln=16,r=8,p=1$c2FsdA$abc', 'scrypt'],
    ['$7$C6..../....SodiumChloride$kBGj9fHznVYFQMEn/qDCfrDevf9YDtcDdKvEqHJLV8D', 'scrypt'],
    ['$y$j9T$F5Jx5fExrKuPp53xLKQ..1$X3DX6M94c7o.9agCG9G317fhZg9SqC.5i5rd.RhAtQ7', 'yescrypt'],
    ['$6$rounds=5000$salt$hash', 'SHA-512 crypt (Linux password files)'],
    ['$5$salt$hash', 'SHA-256 crypt (Linux password files)'],
    ['$1$salt$hash', 'MD5 crypt'],
    ['$apr1$salt$hash', 'Apache MD5 (htpasswd)'],
    ['$P$B55D6LjfHDkINU5wF.v2BuuzO0/XPk/', 'phpass (WordPress, phpBB)'],
    ['$H$9IQRaTwmfeRo7ud9Fh4E2PdI0S3r.L0', 'phpass (WordPress, phpBB)'],
    ['$pbkdf2-sha256$29000$salt$hash', 'PBKDF2 (passlib)'],
    ['$pbkdf2$1000$salt$hash', 'PBKDF2 (passlib)'],
    ['pbkdf2_sha256$600000$salt$hash=', 'PBKDF2 with SHA-256 (Django)'],
    ['sha1$a1976$a36cc8cbf81742a8fb52e221aaeab48ed7f58ab4', 'Salted SHA1 (old Django)'],
    ['md5$salt$0123456789abcdef0123456789abcdef', 'Salted MD5 (old Django)'],
    ['{SSHA}DkMTwBl+a/3DQTxCYEApdUtNXGgdUac3', 'Salted SHA-1 (LDAP)'],
    ['{sha}W6ph5Mm5Pz8GgiULbPgzG37mj9g=', 'SHA-1 in Base64 (LDAP, htpasswd)'],
    ['*2470C0C06DEE42FD1618BB99005ADCA2EC9D1E19', 'MySQL password hash (version 4.1 and later)'],
    [`0x0100${hex(48)}`, 'SQL Server password hash (2005 to 2008)'],
    [`0x0200${hex(128)}${hex(8)}`, 'SQL Server password hash (2012 and later)'],
    [
      'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl',
      'Not a hash: this looks like a JSON Web Token (JWT)',
    ],
    ['017f22e2-79b0-7cc3-98c4-dc0c0c07398f', 'Not a hash: this looks like a UUID'],
  ])('knows %s', (hash, answer) => {
    expect(identifyHash(hash)).toBe(answer)
  })

  it.each([
    ['1B2M2Y8AsgTpgAmY7PhCfg==', 'MD5 written in Base64 (24 characters)'],
    ['2jmj7l5rSw0yVb/vlWAYkK/YBwk=', 'SHA-1 written in Base64 (28 characters)'],
    ['47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=', 'SHA-256 written in Base64 (44 characters)'],
    [`${'A'.repeat(63)}+`, 'SHA-384 written in Base64 (64 characters)'],
    [`${'A'.repeat(86)}==`, 'SHA-512 written in Base64 (88 characters)'],
  ])('reads a digest in Base64: %s', (hash, answer) => {
    expect(identifyHash(hash)).toBe(answer)
  })

  it('says so when nothing fits', () => {
    expect(identifyHash('abc123')).toBe('No known hash has this shape (6 hex digits)')
    expect(identifyHash('hello world')).toBe('No known hash has this shape (11 characters)')
    expect(identifyHash('')).toBe('No known hash has this shape (0 characters)')
    expect(identifyHash('A'.repeat(30))).toBe('No known hash has this shape (30 hex digits)')
    expect(identifyHash('Zm9v')).toBe('No known hash has this shape (4 characters)')
  })
})
