import { relations } from 'drizzle-orm';
import {
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export enum RoleName {
  ADMIN = 'ADMIN',
  LIBRARIAN = 'LIBRARIAN',
  USER = 'USER',
}

export const roleNameEnum = pgEnum('RoleName', [
  RoleName.ADMIN,
  RoleName.LIBRARIAN,
  RoleName.USER,
]);

export const roles = pgTable('roles', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: roleNameEnum('name').notNull().unique(),
});

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone'),
  createdAt: timestamp('createdAt', { precision: 3 }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { precision: 3 })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const userRoles = pgTable(
  'user_roles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('userId')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    roleId: uuid('roleId')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
  },
  (t) => [unique().on(t.userId, t.roleId)],
);

export const credentials = pgTable('credentials', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('userId')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  username: text('username').notNull().unique(),
  passwordHash: text('passwordHash').notNull(),
});

export const books = pgTable('books', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  author: text('author').notNull(),
  isbn: text('isbn').unique(),
  copies: integer('copies').notNull().default(1),
  createdAt: timestamp('createdAt', { precision: 3 }).notNull().defaultNow(),
});

export const borrowed = pgTable('borrowed', {
  id: uuid('id').primaryKey().defaultRandom(),
  bookUuid: uuid('bookUuid')
    .notNull()
    .references(() => books.id, { onDelete: 'cascade' }),
  userId: uuid('userId')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  dateBorrowed: timestamp('dateBorrowed', { precision: 3 })
    .notNull()
    .defaultNow(),
  borrowPeriod: integer('borrowPeriod').notNull(),
  returnedAt: timestamp('returnedAt', { precision: 3 }),
});

export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(userRoles),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  credential: one(credentials, {
    fields: [users.id],
    references: [credentials.userId],
  }),
  roles: many(userRoles),
  borrowed: many(borrowed),
}));

export const userRolesRelations = relations(userRoles, ({ one }) => ({
  user: one(users, { fields: [userRoles.userId], references: [users.id] }),
  role: one(roles, { fields: [userRoles.roleId], references: [roles.id] }),
}));

export const credentialsRelations = relations(credentials, ({ one }) => ({
  user: one(users, { fields: [credentials.userId], references: [users.id] }),
}));

export const booksRelations = relations(books, ({ many }) => ({
  borrowed: many(borrowed),
}));

export const borrowedRelations = relations(borrowed, ({ one }) => ({
  book: one(books, { fields: [borrowed.bookUuid], references: [books.id] }),
  user: one(users, { fields: [borrowed.userId], references: [users.id] }),
}));
