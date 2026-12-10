export default {
  slug: 'bracket-generator',
  title: 'Bracket generator',
  description:
    'Make a printable single-elimination tournament bracket for 2 to 32 players or teams, seeded or drawn at random, with byes.',
  kind: 'custom',
  keywords: [
    'tournament bracket',
    'bracket maker',
    'knockout bracket',
    'playoff bracket',
    'single elimination',
  ],
  related: ['team-generator', 'random-picker', 'tier-list-maker'],
  notice:
    'With a number of players that is not 2, 4, 8, 16 or 32, the first players of the list get a bye: they start in the second round.',
}
