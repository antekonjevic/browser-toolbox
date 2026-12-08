// Browsers word a failed dynamic import differently.
const CHUNK_LOAD_MESSAGES = [
  'Failed to fetch dynamically imported module', // Chrome, Edge
  'error loading dynamically imported module', // Firefox
  'Importing a module script failed', // Safari
]

/**
 * True when a page's code couldn't be downloaded, typically because a newer
 * version was deployed and the old file is gone, or because the device is
 * offline before the first visit finished caching.
 */
export function isChunkLoadError(error) {
  const message = error instanceof Error ? error.message : ''
  return CHUNK_LOAD_MESSAGES.some((text) => message.includes(text))
}
