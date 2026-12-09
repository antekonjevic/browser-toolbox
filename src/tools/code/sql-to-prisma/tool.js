import { DATABASE_FIELD } from '#lib/codegen/sql-ddl.js'
import { sqlToPrisma } from '#lib/codegen/sql-prisma.js'

export const inputLabel = 'SQL'
export const outputLabel = 'Prisma schema'

export const options = [DATABASE_FIELD]

export const run = (input, { database }) => sqlToPrisma(input, { database })

export const examples = [
  {
    input:
      "CREATE TYPE role AS ENUM ('admin', 'editor');\n\nCREATE TABLE users (\n  id serial PRIMARY KEY,\n  email varchar(255) NOT NULL UNIQUE,\n  role role NOT NULL DEFAULT 'editor',\n  created_at timestamptz NOT NULL DEFAULT now()\n);\n\nCREATE TABLE posts (\n  id serial PRIMARY KEY,\n  author_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,\n  title text NOT NULL,\n  published boolean NOT NULL DEFAULT false\n);\n\nCREATE INDEX posts_author_idx ON posts (author_id);",
    output:
      'model User {\n  id        Int      @id @default(autoincrement())\n  email     String   @unique @db.VarChar(255)\n  role      Role     @default(editor)\n  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)\n  posts     Post[]\n\n  @@map("users")\n}\n\nmodel Post {\n  id        Int     @id @default(autoincrement())\n  authorId  Int     @map("author_id")\n  title     String\n  published Boolean @default(false)\n  author    User    @relation(fields: [authorId], references: [id], onDelete: Cascade)\n\n  @@index([authorId], map: "posts_author_idx")\n  @@map("posts")\n}\n\nenum Role {\n  admin\n  editor\n\n  @@map("role")\n}',
  },
  {
    input:
      "CREATE TABLE `orders` (\n  `id` int unsigned NOT NULL AUTO_INCREMENT,\n  `status` enum('open','paid') NOT NULL DEFAULT 'open',\n  `total` decimal(10,2) NOT NULL,\n  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n  PRIMARY KEY (`id`)\n) ENGINE=InnoDB;",
    options: {
      database: 'mysql',
    },
    output:
      'model Order {\n  id        Int         @id @default(autoincrement()) @db.UnsignedInt\n  status    OrderStatus @default(open)\n  total     Decimal     @db.Decimal(10, 2)\n  updatedAt DateTime    @default(now()) @updatedAt @map("updated_at") @db.Timestamp(0)\n\n  @@map("orders")\n}\n\nenum OrderStatus {\n  open\n  paid\n}',
  },
  {
    input:
      'CREATE TABLE notes (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  body TEXT NOT NULL,\n  pinned BOOLEAN NOT NULL DEFAULT 0\n);',
    options: {
      database: 'sqlite',
    },
    output:
      'model Note {\n  id     Int     @id @default(autoincrement())\n  body   String\n  pinned Boolean @default(false)\n\n  @@map("notes")\n}',
  },
]

export const invalid = [
  'SELECT * FROM users',
  'CREATE TABLE users (id int',
  'CREATE TABLE users ()',
]
