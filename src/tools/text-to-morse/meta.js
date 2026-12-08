export default {
  slug: 'text-to-morse',
  title: 'Text to Morse code',
  description:
    'Translate text into International Morse code, with letters separated by spaces and words by slashes.',
  category: 'encoding',
  kind: 'transform',
  keywords: ['morse code translator', 'morse encoder', 'dots and dashes', 'sos in morse'],
  related: ['morse-to-text', 'text-to-nato-alphabet'],
  inverse: 'morse-to-text',
  roundTrip: true,
  notice:
    'To hear Morse code or flash it as light, try the Morse coder at antekonjevic.github.io/browser-morse-coder.',
}
