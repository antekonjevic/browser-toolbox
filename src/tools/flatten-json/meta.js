export default {
  slug: 'flatten-json',
  title: 'Flatten JSON',
  description:
    'Turn nested JSON into one level of dotted paths, such as user.address.city, with a choice of separator and array style.',
  category: 'formatting',
  kind: 'transform',
  keywords: ['json flatten', 'dot notation', 'nested to flat', 'json paths', 'flat json'],
  related: ['unflatten-json', 'json-to-csv'],
  inverse: 'unflatten-json',
  roundTrip: true,
}
