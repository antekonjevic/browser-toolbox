import { LIMITS, socialLengths } from '#lib/text/social-limits.js'

export const fields = [{ id: 'text', type: 'textarea', label: 'Your post', default: '', rows: 6 }]

/**
 * How much of each limit the text uses: { characters, [limit id]: { used, left } }.
 * `left` is below zero when the text is too long.
 */
export function build({ text }) {
  const lengths = socialLengths(text)
  const result = { characters: lengths.plain }
  for (const { id, limit, counting = 'plain' } of LIMITS) {
    result[id] = { used: lengths[counting], left: limit - lengths[counting] }
  }
  return result
}

export const examples = [
  {
    values: {
      text: 'We just shipped dark mode 🎉 Read how we built it: https://example.com/blog/2026/dark-mode-in-depth #buildinpublic',
    },
    note: 'A post with an emoji and a long link',
    includes: {
      characters: 113,
      // The link counts as 23 characters on X and Mastodon, the emoji as 2 on X.
      'x-post': { used: 89, left: 191 },
      'mastodon-post': { used: 88, left: 412 },
      'bluesky-post': { used: 113, left: 187 },
      'tiktok-bio': { used: 113, left: -33 },
    },
  },
  {
    // Chinese characters and every kind of emoji count as two on X.
    values: { text: '漢字 👍🏽 é 1\u{fe0f}⃣ 🇭🇷' },
    includes: {
      characters: 10,
      'x-post': { used: 15, left: 265 },
      'threads-post': { used: 10, left: 490 },
    },
  },
  { values: { text: '' }, includes: { characters: 0, 'x-post': { used: 0, left: 280 } } },
]
