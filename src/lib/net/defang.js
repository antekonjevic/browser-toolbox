// Defanging: writing web addresses, IP addresses and email addresses so that
// nothing turns them into links by accident, and undoing it.

const SCHEMES = { http: 'hxxp', https: 'hxxps', ftp: 'fxp', ftps: 'fxps' }
const BACK = { hxxp: 'http', hxxps: 'https', fxp: 'ftp', fxps: 'ftps' }
const dots = (text) => text.replace(/\./g, '[.]')

// An address with a scheme, an email address, an IPv4 address, or a host name.
// The repeats are bounded by what the standards allow (63 characters to a
// label, 127 labels to a name, 64 characters before the @), so that a long
// run of letters and dots that is no address is given up on quickly.
const FOUND =
  /\b(https?|ftps?):\/\/([^\s/?#<>"']+)([^\s<>"']*)|([\w.+-]{1,64})@((?:[\w-]{1,63}\.){1,127}[a-z]{2,})\b|\b\d{1,3}(?:\.\d{1,3}){3}\b|\b(?:[a-z0-9-]{1,63}\.){1,127}[a-z]{2,}\b/gi

/**
 * Defangs every address in a text: http becomes hxxp, and the dots of host
 * names and IP addresses become [.]. `colon` also writes :// as [://];
 * `emails` breaks the @ of email addresses too.
 */
export function defang(text, { colon = false, emails = true } = {}) {
  const change = (match, scheme, host, rest, user, domain) => {
    if (scheme) {
      // A full stop or bracket after an address belongs to the sentence around it.
      const [, address, after] = /^(.*?)([.,;:!?)\]]*)$/.exec(host + rest)
      const end = address.search(/[/?#]/)
      const name = end === -1 ? address : address.slice(0, end)
      const cased = scheme === scheme.toUpperCase() ? (s) => s.toUpperCase() : (s) => s
      return `${cased(SCHEMES[scheme.toLowerCase()])}${colon ? '[://]' : '://'}${dots(name)}${address.slice(name.length)}${after}`
    }
    if (user) return emails ? `${user}[@]${dots(domain)}` : match
    return dots(match)
  }
  // Word by word, so that a very long run of letters is passed over at once.
  return text.replace(/[^\s<>"']+/g, (word) =>
    /[.@]/.test(word) ? word.replace(FOUND, change) : word,
  )
}

/** Puts defanged addresses back: hxxp, [.], (.), {.}, [dot], [:], [://], [@], [at] and the like. */
export function refang(text) {
  return text
    .replace(/\b(hxxps?|fxps?)(?=\[?:)/gi, (scheme) => {
      const plain = BACK[scheme.toLowerCase()]
      return scheme === scheme.toUpperCase() ? plain.toUpperCase() : plain
    })
    .replace(/\[:\/\/\]|\[:\]\/\//g, '://')
    .replace(/\[\.\]|\(\.\)|\{\.\}|\[dot\]|\(dot\)|\\\./gi, '.')
    .replace(/\[@\]|\(@\)|\[at\]|\(at\)/gi, '@')
    .replace(/\[:\]/g, ':')
}
