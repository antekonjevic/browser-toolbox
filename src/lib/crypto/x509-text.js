// What a certificate or a certificate signing request says, as lines of text.
import { relativeTime } from '#lib/time/relative.js'
import { colons, nameText, signatureFits, signatureName } from './x509.js'

const UNCHECKED = 'not checked: this page cannot check this kind of signature'
const stamp = (date) => `${date.toISOString().slice(0, 19).replace('T', ' ')} UTC`

async function fingerprint(algorithm, bytes) {
  return colons(new Uint8Array(await crypto.subtle.digest(algorithm, bytes)))
}

/** Extensions as lines: one line each, or a heading with its entries indented under it. */
function extensionLines(extensions) {
  return extensions.flatMap(({ name, critical, lines }) => {
    const title = critical ? `${name} (critical)` : name
    return lines.length === 1
      ? [`${title}: ${lines[0]}`]
      : [`${title}:`, ...lines.map((line) => `  ${line}`)]
  })
}

const DAY = 86_400_000

/** "in 81 days", "3 days ago"; in hours or minutes when it is nearer than two days. */
function distance(date, now) {
  const days = Math.floor(Math.abs(date - now) / DAY)
  if (days < 2) return relativeTime(date / 1000, +now)
  const count = `${days.toLocaleString('en-US')} days`
  return date > now ? `in ${count}` : `${count} ago`
}

function validity({ notBefore, notAfter }, now) {
  if (now < notBefore) return `not valid yet (starts ${distance(notBefore, now)})`
  const when = distance(notAfter, now)
  return now > notAfter ? `expired ${when}` : `valid now (expires ${when})`
}

/** What the signature check found, among the certificates of the same input. */
async function signatureStatus(certificate, all) {
  const issuers = all.filter(({ subjectDer }) => subjectDer === certificate.issuerDer)
  if (issuers.length === 0) return 'not checked: the certificate of the issuer is not in the input'
  const whose = (issuer) =>
    issuer === certificate
      ? 'the key of this certificate itself (self-signed)'
      : `the key of certificate ${all.indexOf(issuer) + 1}`
  const results = await Promise.all(
    issuers.map(async (issuer) => [issuer, await signatureFits(certificate, issuer.key)]),
  )
  const good = results.find(([, fits]) => fits === true)
  if (good) return `valid: made with ${whose(good[0])}`
  const bad = results.find(([, fits]) => fits === false)
  if (bad) return `NOT VALID: it was not made with ${whose(bad[0])}`
  return UNCHECKED
}

/**
 * Certificates as text, at the moment `now`. The signature of each is checked
 * against the certificates of the same list that could have issued it.
 */
export async function certificatesText(certificates, now) {
  const sections = await Promise.all(
    certificates.map(async (certificate, index) => {
      const { subject, issuer, notBefore, notAfter, key, extensions, der } = certificate
      return [
        ...(certificates.length > 1 ? [`Certificate ${index + 1} of ${certificates.length}`] : []),
        `Subject: ${nameText(subject) || '(empty)'}`,
        `Issuer: ${nameText(issuer) || '(empty)'}`,
        `Valid from: ${stamp(notBefore)}`,
        `Valid until: ${stamp(notAfter)}`,
        `Status: ${validity(certificate, now)}`,
        `Serial number: ${certificate.serial}`,
        `Version: ${certificate.version}`,
        `Public key: ${key.text}`,
        `Signature algorithm: ${signatureName(certificate.signatureOid)}`,
        `Signature check: ${await signatureStatus(certificate, certificates)}`,
        ...extensionLines(extensions),
        `SHA-256 fingerprint: ${await fingerprint('SHA-256', der)}`,
        `SHA-1 fingerprint: ${await fingerprint('SHA-1', der)}`,
        `Public key SHA-256: ${await fingerprint('SHA-256', key.spki)}`,
      ].join('\n')
    }),
  )
  return sections.join('\n\n')
}

/** Certificate signing requests as text. Each is signed with its own key, which is checked. */
export async function requestsText(requests) {
  const sections = await Promise.all(
    requests.map(async (request, index) => {
      const fits = await signatureFits(request, request.key)
      const verdict =
        fits === null
          ? UNCHECKED
          : fits
            ? 'valid: made with the key of this request'
            : 'NOT VALID: it was not made with the key of this request'
      return [
        ...(requests.length > 1 ? [`Request ${index + 1} of ${requests.length}`] : []),
        `Subject: ${nameText(request.subject) || '(empty)'}`,
        `Public key: ${request.key.text}`,
        `Signature algorithm: ${signatureName(request.signatureOid)}`,
        `Signature check: ${verdict}`,
        ...extensionLines(request.extensions).map((line) => line.replace(/^(?! )/, 'Asks for: ')),
        ...request.attributes.map(({ name, value }) => `Attribute ${name}: ${value}`),
        `Public key SHA-256: ${await fingerprint('SHA-256', request.key.spki)}`,
      ].join('\n')
    }),
  )
  return sections.join('\n\n')
}
