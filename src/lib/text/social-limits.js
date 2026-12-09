// Character limits of social networks. The networks change these from time to
// time: when one does, update the list and the date.
import { graphemes } from './lines.js'

/** When the limits were last checked. */
export const CHECKED = 'December 2026'

/**
 * { id, network, place, limit, counting? }. `counting` is 'x' where the
 * network weighs characters as X does, and 'links' where every link counts
 * as 23 characters; elsewhere a character is what a reader sees as one.
 */
export const LIMITS = [
  { id: 'x-post', network: 'X', place: 'Post', limit: 280, counting: 'x' },
  { id: 'x-premium', network: 'X', place: 'Post with Premium', limit: 25000, counting: 'x' },
  { id: 'x-bio', network: 'X', place: 'Bio', limit: 160 },
  { id: 'bluesky-post', network: 'Bluesky', place: 'Post', limit: 300 },
  { id: 'threads-post', network: 'Threads', place: 'Post', limit: 500 },
  { id: 'mastodon-post', network: 'Mastodon', place: 'Post', limit: 500, counting: 'links' },
  { id: 'instagram-caption', network: 'Instagram', place: 'Caption', limit: 2200 },
  { id: 'instagram-bio', network: 'Instagram', place: 'Bio', limit: 150 },
  { id: 'facebook-post', network: 'Facebook', place: 'Post', limit: 63206 },
  { id: 'linkedin-post', network: 'LinkedIn', place: 'Post', limit: 3000 },
  { id: 'linkedin-comment', network: 'LinkedIn', place: 'Comment', limit: 1250 },
  { id: 'linkedin-headline', network: 'LinkedIn', place: 'Headline', limit: 220 },
  { id: 'tiktok-caption', network: 'TikTok', place: 'Caption', limit: 2200 },
  { id: 'tiktok-bio', network: 'TikTok', place: 'Bio', limit: 80 },
  { id: 'youtube-title', network: 'YouTube', place: 'Title', limit: 100 },
  { id: 'youtube-description', network: 'YouTube', place: 'Description', limit: 5000 },
  { id: 'pinterest-title', network: 'Pinterest', place: 'Pin title', limit: 100 },
  { id: 'pinterest-description', network: 'Pinterest', place: 'Pin description', limit: 500 },
  { id: 'reddit-title', network: 'Reddit', place: 'Post title', limit: 300 },
  { id: 'discord-message', network: 'Discord', place: 'Message', limit: 2000 },
]

const LINK = /\b(?:https?:\/\/|www\.)\S+/gi
// What X and Mastodon count for a link, however long it is.
const LINK_LENGTH = 23

// Drawn as a picture: an emoji by default, a flag, a keycap, or a sign made
// an emoji by a variation selector (© alone is text).
const EMOJI = /\p{Emoji_Presentation}|\p{Regional_Indicator}|[\u{fe0f}\u{20e3}]/u

// Code points X counts as one character: Latin, Greek, Cyrillic and other
// alphabets, and common punctuation. Everything else counts as two.
const light = (code) =>
  code <= 4351 ||
  (code >= 8192 && code <= 8205) ||
  (code >= 8208 && code <= 8223) ||
  (code >= 8242 && code <= 8247)

/** The length of a text for each way of counting: { plain, links, x }. */
export function socialLengths(text) {
  const normal = text.normalize('NFC')
  const linkCount = (normal.match(LINK) ?? []).length
  const withoutLinks = graphemes(normal.replace(LINK, ''))
  let weighted = 0
  for (const char of withoutLinks) {
    // An emoji counts as two, however many code points it is made of.
    if (EMOJI.test(char)) weighted += 2
    else for (const point of char) weighted += light(point.codePointAt(0)) ? 1 : 2
  }
  return {
    plain: graphemes(normal).length,
    links: withoutLinks.length + linkCount * LINK_LENGTH,
    x: weighted + linkCount * LINK_LENGTH,
  }
}
