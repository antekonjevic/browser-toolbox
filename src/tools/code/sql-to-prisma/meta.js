export default {
  slug: 'sql-to-prisma',
  title: 'SQL to Prisma schema',
  description:
    'Turn SQL CREATE TABLE statements into Prisma models, with relations, enums, indexes and native types for PostgreSQL, MySQL or SQLite.',
  kind: 'transform',
  keywords: [
    'create table to prisma',
    'ddl to prisma',
    'prisma model generator',
    'sql schema',
    'schema.prisma',
  ],
  related: ['sql-to-drizzle', 'json-to-mysql-schema', 'json-to-mongoose-schema'],
  notice:
    'The output holds the models only. Add your own datasource and generator blocks, and compare the result with what "prisma db pull" reads from a live database.',
}
