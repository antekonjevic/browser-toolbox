export default {
  slug: 'sql-escape',
  title: 'SQL escape',
  description:
    'Escape text as a SQL string literal: quotes doubled for standard SQL, backslash escapes for MySQL, or a PostgreSQL E string.',
  kind: 'transform',
  keywords: [
    'escape sql string',
    'sql quote escape',
    'mysql real escape string',
    'escape single quote sql',
    'sql string literal',
    'postgres escape string',
  ],
  related: ['sql-unescape', 'sql-in-clause-generator', 'csv-to-sql', 'json-escape'],
  inverse: 'sql-unescape',
  roundTrip: true,
}
