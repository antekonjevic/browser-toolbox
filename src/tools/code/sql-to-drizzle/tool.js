import { DATABASE_FIELD } from '#lib/codegen/sql-ddl.js'
import { sqlToDrizzle } from '#lib/codegen/sql-drizzle.js'

export const inputLabel = 'SQL'
export const outputLabel = 'Drizzle schema'

export const options = [DATABASE_FIELD]

export const run = (input, { database }) => sqlToDrizzle(input, { database })

export const examples = [
  {
    input:
      "CREATE TYPE role AS ENUM ('admin', 'editor');\n\nCREATE TABLE users (\n  id serial PRIMARY KEY,\n  email varchar(255) NOT NULL UNIQUE,\n  role role NOT NULL DEFAULT 'editor',\n  created_at timestamptz NOT NULL DEFAULT now()\n);\n\nCREATE TABLE posts (\n  id serial PRIMARY KEY,\n  author_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,\n  title text NOT NULL,\n  published boolean NOT NULL DEFAULT false\n);\n\nCREATE INDEX posts_author_idx ON posts (author_id);",
    output:
      "import {\n  boolean,\n  index,\n  integer,\n  pgEnum,\n  pgTable,\n  serial,\n  text,\n  timestamp,\n  varchar,\n} from 'drizzle-orm/pg-core'\n\nexport const roleEnum = pgEnum('role', ['admin', 'editor'])\n\nexport const users = pgTable('users', {\n  id: serial('id').primaryKey(),\n  email: varchar('email', { length: 255 }).notNull().unique(),\n  role: roleEnum('role').notNull().default('editor'),\n  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),\n})\n\nexport const posts = pgTable(\n  'posts',\n  {\n    id: serial('id').primaryKey(),\n    authorId: integer('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),\n    title: text('title').notNull(),\n    published: boolean('published').notNull().default(false),\n  },\n  (table) => [\n    index('posts_author_idx').on(table.authorId),\n  ],\n)",
  },
  {
    input:
      "CREATE TABLE `orders` (\n  `id` int unsigned NOT NULL AUTO_INCREMENT,\n  `status` enum('open','paid') NOT NULL DEFAULT 'open',\n  `total` decimal(10,2) NOT NULL,\n  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n  PRIMARY KEY (`id`)\n) ENGINE=InnoDB;",
    options: {
      database: 'mysql',
    },
    output:
      "import {\n  decimal,\n  int,\n  mysqlEnum,\n  mysqlTable,\n  timestamp,\n} from 'drizzle-orm/mysql-core'\n\nexport const orders = mysqlTable('orders', {\n  id: int('id', { unsigned: true }).autoincrement().primaryKey(),\n  status: mysqlEnum('status', ['open', 'paid']).notNull().default('open'),\n  total: decimal('total', { precision: 10, scale: 2 }).notNull(),\n  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),\n})",
  },
  {
    input:
      'CREATE TABLE notes (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  body TEXT NOT NULL,\n  pinned BOOLEAN NOT NULL DEFAULT 0\n);',
    options: {
      database: 'sqlite',
    },
    output:
      "import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'\n\nexport const notes = sqliteTable('notes', {\n  id: integer('id').primaryKey({ autoIncrement: true }),\n  body: text('body').notNull(),\n  pinned: integer('pinned', { mode: 'boolean' }).notNull().default(false),\n})",
  },
]

export const invalid = [
  'SELECT * FROM users',
  'CREATE TABLE users (id int',
  'CREATE TABLE users ()',
]
