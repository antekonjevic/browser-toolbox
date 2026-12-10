// X.509 certificates (RFC 5280) and certificate signing requests (PKCS #10,
// RFC 2986), read from their ASN.1 tree.
import { formatBytes } from '#lib/binary/bytes.js'
import { formatV6 } from '#lib/net/random-ip.js'
import { parseAsn1 } from '#lib/serialization/asn1.js'
import { OID_NAMES } from '#lib/serialization/oid-names.js'
import { ToolError } from '#toolkit/tool-error.js'

// ---- Reading the tree -------------------------------------------------------------

/** The content of an element, without its tag and length. */
const body = (bytes, node) =>
  bytes.subarray(node.offset + node.headerLength, node.offset + node.headerLength + node.length)
/** An element as it is encoded, tag and length included. */
const whole = (bytes, node) => bytes.subarray(node.offset, node.end)
const latin1 = (bytes) => String.fromCharCode(...bytes)
/** Bytes the way fingerprints and serial numbers are written: AB:CD:EF. */
export const colons = (bytes) => formatBytes(bytes, 16, { separator: ':', uppercase: true })
/** A whole number without the zero byte that only says it is not negative. */
const unsigned = (data) => (data.length > 1 && data[0] === 0 ? data.subarray(1) : data)
/** The parts of a SEQUENCE or SET. Anything else is not what was expected here. */
function parts(node) {
  if (!node?.constructed) throw new TypeError('not a structure')
  return node.children
}
/** An object identifier as numbers with dots; the tree has its name after it. */
const oidOf = (node) => node.value.split(' ')[0]
const named = (oid) => (OID_NAMES[oid] ? `${oid} (${OID_NAMES[oid]})` : oid)
const isContext = (node, number) => node.tagClass === 'context' && node.tagNumber === number

/**
 * Runs a reader. Whatever goes wrong in it means the same to the person who
 * pasted the input: this is not `what`, or it is damaged.
 */
function reading(what, read) {
  try {
    return read()
  } catch {
    throw new ToolError(
      `This could not be read as ${what}: it is damaged, cut short, or something else.`,
    )
  }
}

// ---- Names ------------------------------------------------------------------------

const SHORT_NAMES = {
  '2.5.4.3': 'CN',
  '2.5.4.6': 'C',
  '2.5.4.7': 'L',
  '2.5.4.8': 'ST',
  '2.5.4.9': 'street',
  '2.5.4.10': 'O',
  '2.5.4.11': 'OU',
  '0.9.2342.19200300.100.1.1': 'UID',
  '0.9.2342.19200300.100.1.25': 'DC',
}

/** A distinguished name: a list of parts, each a list of `{ oid, name, value }`. */
const readName = (node) =>
  parts(node).map((set) =>
    parts(set).map((pair) => {
      const [type, value] = parts(pair)
      const oid = oidOf(type)
      return { oid, name: SHORT_NAMES[oid] ?? OID_NAMES[oid] ?? oid, value: value.value }
    }),
  )

/** A name on one line, in the order it is stored: "C=HR, O=Example, CN=example.com". */
export const nameText = (parts) =>
  parts
    .map((set) =>
      set.map(({ name, value }) => `${name}=${value.replace(/[\\,+"<>;]/g, '\\$&')}`).join('+'),
    )
    .join(', ')

/** The first value of an attribute (such as "2.5.4.3", the common name), or undefined. */
export const nameValue = (name, oid) => name.flat().find((part) => part.oid === oid)?.value

// ---- Public keys and signatures ---------------------------------------------------

const RSA = '1.2.840.113549.1.1.1'
const EC = '1.2.840.10045.2.1'
// The curves browsers can check signatures on: their Web Crypto name, and the
// bytes of each of the two numbers of a signature.
const CURVES = {
  '1.2.840.10045.3.1.7': { name: 'P-256', bits: 256, bytes: 32 },
  '1.3.132.0.34': { name: 'P-384', bits: 384, bytes: 48 },
  '1.3.132.0.35': { name: 'P-521', bits: 521, bytes: 66 },
}

/** A SubjectPublicKeyInfo: `{ text, curve, spki }`. */
function readKey(bytes, node) {
  const [algorithm, key] = parts(node)
  const [type, parameters] = parts(algorithm)
  const oid = oidOf(type)
  const result = { text: OID_NAMES[oid] ?? oid, spki: whole(bytes, node) }
  if (oid === RSA) {
    // The key itself is DER inside the BIT STRING, after the byte that counts unused bits.
    const inner = body(bytes, key).subarray(1)
    const [modulus, exponent] = parts(parseAsn1(inner)[0])
    const bits = BigInt(`0x${formatBytes(body(inner, modulus), 16, { separator: '' })}`)
      .toString(2)
      .length.toLocaleString('en-US')
    result.text = `RSA, ${bits} bits (public exponent ${exponent.value})`
  }
  if (oid === EC) {
    result.curve = oidOf(parameters)
    const curve = CURVES[result.curve]
    result.text = `EC, curve ${curve ? `${curve.name} (${curve.bits} bits)` : named(result.curve)}`
  }
  return result
}

const RSA_SIGNATURE = (hash) => ({ name: 'RSASSA-PKCS1-v1_5', hash })
const ECDSA_SIGNATURE = (hash) => ({ name: 'ECDSA', hash })
// How a signature was made: its name, and how Web Crypto checks it (where it can).
const SIGNATURES = {
  '1.2.840.113549.1.1.4': { name: 'RSA with MD5 (broken: not safe)' },
  '1.2.840.113549.1.1.5': {
    name: 'RSA with SHA-1 (weak: no longer accepted)',
    check: RSA_SIGNATURE('SHA-1'),
  },
  '1.2.840.113549.1.1.11': { name: 'RSA with SHA-256', check: RSA_SIGNATURE('SHA-256') },
  '1.2.840.113549.1.1.12': { name: 'RSA with SHA-384', check: RSA_SIGNATURE('SHA-384') },
  '1.2.840.113549.1.1.13': { name: 'RSA with SHA-512', check: RSA_SIGNATURE('SHA-512') },
  '1.2.840.113549.1.1.10': { name: 'RSASSA-PSS' },
  '1.2.840.10045.4.1': {
    name: 'ECDSA with SHA-1 (weak: no longer accepted)',
    check: ECDSA_SIGNATURE('SHA-1'),
  },
  '1.2.840.10045.4.3.2': { name: 'ECDSA with SHA-256', check: ECDSA_SIGNATURE('SHA-256') },
  '1.2.840.10045.4.3.3': { name: 'ECDSA with SHA-384', check: ECDSA_SIGNATURE('SHA-384') },
  '1.2.840.10045.4.3.4': { name: 'ECDSA with SHA-512', check: ECDSA_SIGNATURE('SHA-512') },
  '1.3.101.112': { name: 'Ed25519', check: { name: 'Ed25519' } },
  '1.3.101.113': { name: 'Ed448' },
}

/** The name of a signature algorithm, such as "RSA with SHA-256". */
export const signatureName = (oid) => SIGNATURES[oid]?.name ?? named(oid)

/** An ECDSA signature as Web Crypto wants it: the two numbers at full length, one after the other. */
function plainEcdsa(signature, size) {
  const raw = new Uint8Array(size * 2)
  for (const [index, node] of parts(parseAsn1(signature)[0]).entries()) {
    const number = body(signature, node)
    // A number may have a zero byte in front, and may be shorter than the full length.
    const digits = number.subarray(number.length > size ? number.length - size : 0)
    raw.set(digits, (index + 1) * size - digits.length)
  }
  return raw
}

/**
 * Whether the signature of a certificate or a request was made with this key
 * (the `key` of a decoded certificate or request): true or false, or null when
 * the algorithm is one this page cannot check.
 */
export async function signatureFits({ signed, signature, signatureOid }, key) {
  const check = SIGNATURES[signatureOid]?.check
  if (!check) return null
  try {
    const curve = CURVES[key.curve]
    const imported = await crypto.subtle.importKey(
      'spki',
      key.spki,
      { ...check, namedCurve: curve?.name },
      false,
      ['verify'],
    )
    const plain = check.name === 'ECDSA' ? plainEcdsa(signature, curve.bytes) : signature
    return await crypto.subtle.verify(check, imported, plain, signed)
  } catch {
    // The key is of another kind than the signature, or the browser lacks the algorithm.
    return null
  }
}

// ---- Extensions -------------------------------------------------------------------

function ipText(data) {
  if (data.length === 4) return data.join('.')
  if (data.length === 16) {
    return formatV6(Array.from({ length: 8 }, (_, i) => (data[i * 2] << 8) | data[i * 2 + 1]))
  }
  return colons(data)
}

/** One GeneralName: "DNS: example.com", "IP: 127.0.0.1" and so on. */
function generalName(bytes, node) {
  const data = body(bytes, node)
  switch (node.tagNumber) {
    case 1:
      return `Email: ${latin1(data)}`
    case 2:
      return `DNS: ${latin1(data)}`
    case 4:
      return `Directory: ${nameText(readName(parts(node)[0]))}`
    case 6:
      return `URI: ${latin1(data)}`
    case 7:
      return `IP: ${ipText(data)}`
    default:
      return `Other name (type ${node.tagNumber}): ${data.length} bytes`
  }
}

const KEY_USAGES = [
  'digital signature',
  'non-repudiation',
  'key encipherment',
  'data encipherment',
  'key agreement',
  'certificate signing',
  'CRL signing',
  'encipher only',
  'decipher only',
]
const KEY_PURPOSES = {
  '1.3.6.1.5.5.7.3.1': 'TLS server (serverAuth)',
  '1.3.6.1.5.5.7.3.2': 'TLS client (clientAuth)',
  '1.3.6.1.5.5.7.3.3': 'code signing',
  '1.3.6.1.5.5.7.3.4': 'email protection',
  '1.3.6.1.5.5.7.3.8': 'time stamping',
  '1.3.6.1.5.5.7.3.9': 'OCSP signing',
  '2.5.29.37.0': 'any purpose',
}
const ACCESS_METHODS = { '1.3.6.1.5.5.7.48.1': 'OCSP', '1.3.6.1.5.5.7.48.2': 'CA issuers' }
const TLS_FEATURES = { 5: 'OCSP must-staple (status_request)', 17: 'status_request_v2' }

/** Every address ([6], a URI) anywhere under these elements. */
const addresses = (bytes, nodes) =>
  nodes.flatMap((node) =>
    node.constructed
      ? addresses(bytes, node.children)
      : isContext(node, 6)
        ? [latin1(body(bytes, node))]
        : [],
  )

// Each extension this page explains: its name, and its value (DER, already
// parsed into `top`) as a list of lines.
const EXTENSIONS = {
  '2.5.29.17': [
    'Subject alternative names',
    (value, top) => parts(top).map((n) => generalName(value, n)),
  ],
  '2.5.29.18': [
    'Issuer alternative names',
    (value, top) => parts(top).map((n) => generalName(value, n)),
  ],
  '2.5.29.15': [
    'Key usage',
    (value, top) => {
      const bits = body(value, top).subarray(1)
      const set = KEY_USAGES.filter((_, index) => (bits[index >> 3] >> (7 - (index & 7))) & 1)
      return [set.join(', ') || 'none']
    },
  ],
  '2.5.29.37': [
    'Extended key usage',
    (value, top) => [
      parts(top)
        .map((node) => KEY_PURPOSES[oidOf(node)] ?? named(oidOf(node)))
        .join(', '),
    ],
  ],
  '2.5.29.19': [
    'Basic constraints',
    (value, top) => {
      const [first, second] = parts(top)
      if (first?.value !== 'TRUE') return ['not a certificate authority']
      const below = second ? `, with at most ${second.value} more below it in a chain` : ''
      return [`certificate authority${below}`]
    },
  ],
  '2.5.29.14': ['Subject key identifier', (value, top) => [colons(body(value, top))]],
  '2.5.29.35': [
    'Authority key identifier',
    (value, top) => {
      const key = parts(top).find((node) => isContext(node, 0))
      return [key ? colons(body(value, key)) : 'given by issuer name and serial number']
    },
  ],
  '1.3.6.1.5.5.7.1.1': [
    'Authority information access',
    (value, top) =>
      parts(top).map((access) => {
        const [method, place] = parts(access)
        const oid = oidOf(method)
        return `${ACCESS_METHODS[oid] ?? named(oid)}: ${generalName(value, place).replace(/^URI: /, '')}`
      }),
  ],
  '2.5.29.31': [
    'CRL distribution points',
    (value, top) => {
      const found = addresses(value, parts(top))
      return found.length > 0 ? found : ['present, without an address']
    },
  ],
  '2.5.29.32': [
    'Certificate policies',
    (value, top) => parts(top).map((policy) => named(oidOf(parts(policy)[0]))),
  ],
  '1.3.6.1.4.1.11129.2.4.2': [
    'Signed certificate timestamps',
    (value, top) => {
      // A list in the TLS way of writing: two bytes of length before the list and before each entry.
      const list = body(value, top)
      let count = 0
      for (let at = 2; at + 2 <= list.length; at += 2 + ((list[at] << 8) | list[at + 1])) count++
      return [`${count} from Certificate Transparency logs`]
    },
  ],
  '1.3.6.1.5.5.7.1.24': [
    'TLS feature',
    (value, top) => [
      parts(top)
        .map((node) => TLS_FEATURES[node.value] ?? `feature ${node.value}`)
        .join(', '),
    ],
  ],
}

/** The extensions of a certificate, or those a request asks for. */
function readExtensions(bytes, list) {
  return parts(list).map((extension) => {
    const fields = parts(extension)
    const oid = oidOf(fields[0])
    const value = body(bytes, fields.at(-1))
    const [name, explain] = EXTENSIONS[oid] ?? [named(oid)]
    let lines = [`${value.length} bytes`]
    if (explain) {
      try {
        lines = explain(value, parseAsn1(value)[0])
      } catch {
        lines = [`${value.length} bytes that could not be read`]
      }
    }
    return { oid, name, critical: fields.length === 3 && fields[1].value === 'TRUE', lines }
  })
}

// ---- Certificates and requests ----------------------------------------------------

/** The moment a UTCTime or GeneralizedTime stands for. */
function readTime(node) {
  // The tree has the time in words after the raw value: "(2026-12-08 19:49:19 UTC)".
  const [, date, time] = node.value.match(/\((\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) UTC\)$/)
  const moment = new Date(`${date}T${time}Z`)
  if (Number.isNaN(moment.getTime())) throw new TypeError('no such date')
  return moment
}

/**
 * A certificate from its DER bytes: `version`, `serial`, `issuer` and
 * `subject` (names, see `nameText`), `selfIssued`, `notBefore` and `notAfter`
 * (dates), `key`, `extensions`, `signatureOid`, and the bytes a signature
 * check needs (`signed`, `signature`) or a fingerprint is made of (`der`).
 */
export function decodeCertificate(bytes) {
  return reading('a certificate', () => {
    const [top] = parseAsn1(bytes)
    const [content, algorithm, signature] = parts(top)
    const fields = [...parts(content)]
    // Version 1 certificates leave the version out.
    const version = isContext(fields[0], 0) ? Number(parts(fields.shift())[0].value) + 1 : 1
    const [serial, , issuer, validity, subject, key, ...more] = fields
    const [notBefore, notAfter] = parts(validity)
    const extensions = more.find((node) => isContext(node, 3))
    return {
      version,
      serial: colons(unsigned(body(bytes, serial))),
      issuer: readName(issuer),
      subject: readName(subject),
      issuerDer: whole(bytes, issuer).join(),
      subjectDer: whole(bytes, subject).join(),
      notBefore: readTime(notBefore),
      notAfter: readTime(notAfter),
      key: readKey(bytes, key),
      extensions: extensions ? readExtensions(bytes, parts(extensions)[0]) : [],
      signatureOid: oidOf(parts(algorithm)[0]),
      signed: whole(bytes, content),
      signature: body(bytes, signature).subarray(1),
      der: whole(bytes, top),
    }
  })
}

const EXTENSION_REQUEST = '1.2.840.113549.1.9.14'

/**
 * A certificate signing request from its DER bytes: `subject`, `key`,
 * `extensions` (those it asks for), `attributes` (the others, as
 * `{ name, value }`), `signatureOid`, `signed`, `signature` and `der`.
 */
export function decodeCsr(bytes) {
  return reading('a certificate signing request', () => {
    const [top] = parseAsn1(bytes)
    const [content, algorithm, signature] = parts(top)
    const [version, subject, key, attributeSet] = parts(content)
    // A certificate has a serial number or a version in a [0] here, a request the number 0.
    if (version.value !== '0') throw new TypeError('not a request')
    const attributes = (attributeSet?.children ?? []).map((attribute) => {
      const [type, values] = parts(attribute)
      return { oid: oidOf(type), first: parts(values)[0] }
    })
    const asked = attributes.find(({ oid }) => oid === EXTENSION_REQUEST)
    return {
      subject: readName(subject),
      key: readKey(bytes, key),
      extensions: asked ? readExtensions(bytes, asked.first) : [],
      attributes: attributes
        .filter(({ oid }) => oid !== EXTENSION_REQUEST)
        .map(({ oid, first }) => ({ name: OID_NAMES[oid] ?? oid, value: first.value })),
      signatureOid: oidOf(parts(algorithm)[0]),
      signed: whole(bytes, content),
      signature: body(bytes, signature).subarray(1),
      der: whole(bytes, top),
    }
  })
}
