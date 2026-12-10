export default {
  slug: 'screen-resolution-checker',
  title: 'Screen resolution checker',
  description:
    'See the resolution of your screen: its size in CSS pixels and in physical pixels, the pixel ratio, aspect ratio, color depth and orientation.',
  kind: 'custom',
  keywords: [
    'what is my screen resolution',
    'my screen size',
    'monitor resolution',
    'display resolution test',
    'screen size in pixels',
    'check screen resolution',
  ],
  related: [
    'viewport-size-checker',
    'device-pixel-ratio-checker',
    'dead-pixel-test',
    'aspect-ratio-calculator',
  ],
  notice:
    'A browser knows the screen in CSS pixels and the pixel ratio; the physical pixels are the two multiplied. Zooming the page changes the pixel ratio in most browsers, so set the zoom to 100% for the physical pixels to be right. Some browsers round or hide these numbers to make you harder to track.',
}
