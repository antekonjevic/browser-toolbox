export default {
  slug: 'refang-urls',
  title: 'Refang URLs and IPs',
  description:
    'Turn defanged indicators back into working ones: hxxp becomes http, and [.], (.), [dot], [:] and [@] become plain characters.',
  kind: 'transform',
  keywords: [
    'refang url',
    'refang ip',
    'hxxp to http',
    'undo defang',
    'ioc refang',
    'restore defanged link',
  ],
  related: ['defang-urls', 'url-extractor', 'url-parser'],
  inverse: 'defang-urls',
}
