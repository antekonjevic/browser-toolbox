// The time claims of a JWT payload in words. `now` is in milliseconds.
import { relativeTime } from '#lib/time/relative.js'

const CLAIMS = [
  ['iat', 'Issued'],
  ['nbf', 'Not before'],
  ['exp', 'Expires'],
]

const isTime = (value) => typeof value === 'number' && Math.abs(value) <= 8.64e12

/** 2026-12-08 20:41:21 UTC */
export const formatUtc = (seconds) =>
  `${new Date(seconds * 1000)
    .toISOString()
    .replace('T', ' ')
    .replace(/\.\d+Z$/, '')} UTC`

/** iat, nbf and exp, when the payload has them as numbers. */
export function claimTimes(payload, now, timeZone) {
  if (typeof payload !== 'object' || payload === null) return []
  const local = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'long', timeZone })
  return CLAIMS.filter(([claim]) => isTime(payload[claim])).map(([claim, label]) => {
    const seconds = payload[claim]
    return {
      claim,
      label,
      utc: formatUtc(seconds),
      local: local.format(seconds * 1000),
      relative: relativeTime(seconds, now),
    }
  })
}

/**
 * Whether the token is in date (RFC 7519: not on or after exp, not before nbf).
 * `expired` marks the cases a server would refuse.
 */
export function tokenStatus(payload, now) {
  const exp = isTime(payload?.exp) ? payload.exp : null
  const nbf = isTime(payload?.nbf) ? payload.nbf : null
  if (exp !== null && now >= exp * 1000) {
    return { expired: true, text: `Expired ${relativeTime(exp, now)}.` }
  }
  if (nbf !== null && now < nbf * 1000) {
    return { expired: true, text: `Not valid yet: it becomes valid ${relativeTime(nbf, now)}.` }
  }
  if (exp !== null)
    return { expired: false, text: `Not expired: it expires ${relativeTime(exp, now)}.` }
  return { expired: false, text: 'This token has no expiry time (exp claim).' }
}

// Signed with HMAC-SHA256 and the secret "toolbox-example-secret".
export const SAMPLE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsImFkbWluIjp0cnVlLCJpYXQiOjE3NjUxNTIwMDAsImV4cCI6MjA4Mjc1ODQwMH0.YqlG2WKFXTOBGFUAatLAQq-qILUDf3f9y5rsxcXdDpM'
