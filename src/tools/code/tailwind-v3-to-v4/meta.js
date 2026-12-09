export default {
  slug: 'tailwind-v3-to-v4',
  title: 'Tailwind v3 to v4 theme',
  description:
    'Convert a Tailwind CSS 3 config file to the CSS of Tailwind 4: an @theme block of variables, plus plugins, dark mode and prefix.',
  kind: 'transform',
  keywords: [
    'tailwind.config.js to css',
    'tailwind 4 migration',
    '@theme',
    'tailwind upgrade',
    'theme variables',
  ],
  related: ['tailwind-v4-to-v3', 'css-to-tailwind', 'css-to-js'],
  inverse: 'tailwind-v4-to-v3',
  notice:
    'The config is read as text and never run, so a value that is computed or imported is left out and listed in a comment at the end.',
}
