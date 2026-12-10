export default {
  slug: 'microphone-test',
  title: 'Microphone test',
  description:
    'Check that your microphone works: watch its level as you speak, see if it is muted, too quiet or too loud, and record a few seconds to hear yourself.',
  kind: 'custom',
  keywords: [
    'mic test',
    'test my microphone',
    'microphone checker',
    'is my mic working',
    'mic level meter',
    'microphone not working',
    'record and play back',
    'headset mic test',
  ],
  related: ['webcam-test', 'tone-generator', 'keyboard-test', 'white-noise-generator'],
  notice:
    'The browser asks for your permission first. The level is counted in decibels below the loudest the microphone can take: speech at a good volume lands between \u{2212}30 and \u{2212}10 dB. Browsers clean up the sound of a microphone (echo, noise, volume), so a call may sound a little different from the recording here.',
}
