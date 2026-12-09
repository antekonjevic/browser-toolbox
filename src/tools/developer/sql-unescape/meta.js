export default {
  slug: 'sql-unescape',
  title: 'SQL unescape',
  description:
    'Read a SQL string literal back into plain text: doubled quotes, MySQL backslash escapes and PostgreSQL E strings are undone.',
  kind: 'transform',
  keywords: [
    'unescape sql string',
    'sql string to text',
    'remove sql escaping',
    'mysql unescape',
    'decode sql literal',
    'undo doubled quotes',
  ],
  related: ['sql-escape', 'json-unescape', 'shell-unescape'],
  inverse: 'sql-escape',
}
