export default {
  slug: 'unflatten-json',
  title: 'Unflatten JSON',
  description:
    'Turn JSON with dotted keys, such as user.address.city, back into nested objects and arrays.',
  category: 'formatting',
  kind: 'transform',
  keywords: [
    'json unflatten',
    'dot notation to nested',
    'flat to nested json',
    'expand json paths',
  ],
  related: ['flatten-json', 'csv-to-json'],
  inverse: 'flatten-json',
  roundTrip: true,
}
