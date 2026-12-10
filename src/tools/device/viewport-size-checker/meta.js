export default {
  slug: 'viewport-size-checker',
  title: 'Viewport size checker',
  description:
    'See the size of your browser viewport in CSS pixels as you resize the window, with the scrollbar width and the Bootstrap and Tailwind breakpoint.',
  kind: 'custom',
  keywords: [
    'what is my viewport',
    'browser window size',
    'viewport width',
    'inner width',
    'responsive breakpoint checker',
    'window size in pixels',
    'media query width',
  ],
  related: [
    'screen-resolution-checker',
    'device-pixel-ratio-checker',
    'aspect-ratio-calculator',
    'px-to-rem',
  ],
  notice:
    'The viewport is the part of the window that shows the page. Media queries such as min-width compare against its width with the scrollbar; a layout has the width without it. Zooming the page makes the viewport smaller in CSS pixels. The breakpoints are the defaults of Bootstrap 5 and of Tailwind CSS.',
}
