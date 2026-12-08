export default {
  slug: 'text-to-nato-alphabet',
  title: 'Text to NATO alphabet',
  description:
    'Spell out text with the NATO phonetic alphabet (Alfa, Bravo, Charlie…), handy for reading codes over the phone.',
  category: 'encoding',
  kind: 'transform',
  keywords: [
    'phonetic alphabet',
    'nato spelling',
    'military alphabet',
    'icao alphabet',
    'spell it out',
  ],
  related: ['nato-alphabet-to-text', 'text-to-morse'],
  inverse: 'nato-alphabet-to-text',
  roundTrip: true,
}
