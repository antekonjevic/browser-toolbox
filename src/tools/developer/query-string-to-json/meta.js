export default {
  slug: 'query-string-to-json',
  title: 'Query string to JSON',
  description:
    'Turn a URL query string into JSON. Values are decoded, repeated names become lists and brackets such as user[name] become objects.',
  kind: 'transform',
  keywords: [
    'parse query string',
    'url params to json',
    'querystring parser',
    'url parameters to object',
    'search params to json',
    'decode query string',
  ],
  related: ['json-to-query-string', 'url-parser', 'url-decode', 'json-formatter'],
  inverse: 'json-to-query-string',
}
