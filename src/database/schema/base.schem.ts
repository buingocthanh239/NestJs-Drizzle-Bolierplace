import { uuid, timestamp } from 'drizzle-orm/pg-core';

export const BaseFieldSchema = {
  id: uuid('id').primaryKey().defaultRandom(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
};
