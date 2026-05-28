import { pgTable, varchar, integer } from 'drizzle-orm/pg-core';
import { BaseFieldSchema } from './base.schem';

export const cats = pgTable('cats', {
  ...BaseFieldSchema,
  name: varchar('name', { length: 100 }).notNull(),
  age: integer('age').notNull(),
  breed: varchar('breed', { length: 50 }).notNull(),
});
