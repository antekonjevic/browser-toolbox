export default {
  slug: 'dtmf-generator',
  title: 'DTMF tone generator',
  description:
    'Play the touch-tones of a phone keypad: press the keys or type a number, set the tone and gap lengths, and save the sequence as a WAV file.',
  kind: 'custom',
  keywords: [
    'dtmf',
    'dtmf generator',
    'touch tone generator',
    'dial tones',
    'phone keypad tones',
    'dtmf frequencies',
    'dtmf wav',
    'ivr testing',
  ],
  related: ['tone-generator', 'white-noise-generator', 'metronome', 'text-to-speech'],
  notice:
    'Every key sounds two tones at once: one for its row (697, 770, 852 or 941 Hz) and one for its column (1209, 1336, 1477 or 1633 Hz). Both are equally loud here. The keys A to D are part of the standard but are not on ordinary phones. Tones and gaps can be as short as 40 ms, the shortest that telephone equipment has to recognize. A sequence can be up to 200 keys and two minutes long.',
}
