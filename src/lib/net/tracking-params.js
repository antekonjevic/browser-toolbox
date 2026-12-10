// Query parameters that only say where a visitor came from: campaign tags and
// the click ids that ad networks, mail tools and social apps add to links.

const PREFIXES = ['utm_', 'pk_', 'mtm_', 'hsa_', 'vero_', 'oly_', 'trk_', '__hs', '_hs']

const NAMES = new Set([
  // Google
  'gclid',
  'gclsrc',
  'dclid',
  'gbraid',
  'wbraid',
  'gad_source',
  'gad_campaignid',
  'srsltid',
  '_ga',
  '_gl',
  // Meta
  'fbclid',
  'igshid',
  'igsh',
  'mibextid',
  // Microsoft, Yandex, X, TikTok, LinkedIn, Pinterest
  'msclkid',
  'yclid',
  'ysclid',
  '_openstat',
  'twclid',
  'ttclid',
  'li_fat_id',
  'epik',
  // Mail and marketing tools
  'mc_cid',
  'mc_eid',
  'mkt_tok',
  '_ke',
  '_kx',
  'hsctatracking',
  'ml_subscriber',
  'ml_subscriber_hash',
  // Adobe and affiliate networks
  's_cid',
  's_kwcid',
  'ef_id',
  'irclickid',
  'wickedid',
  'rb_clickid',
])

/** Whether a query parameter of this name is there for tracking only. */
export function isTrackingParam(name) {
  const lower = name.toLowerCase()
  return NAMES.has(lower) || PREFIXES.some((prefix) => lower.startsWith(prefix))
}

function decoded(name) {
  try {
    return decodeURIComponent(name)
  } catch {
    return name
  }
}

/**
 * A query string ("a=1&utm_source=mail", without the "?") with its tracking
 * parameters taken out. What stays is left exactly as it was written.
 */
export function stripTracking(query) {
  return query
    .split('&')
    .filter((pair) => pair !== '' && !isTrackingParam(decoded(pair.split('=')[0])))
    .join('&')
}
