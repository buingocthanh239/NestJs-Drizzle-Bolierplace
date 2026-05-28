import { Transactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterDrizzleOrm } from '@nestjs-cls/transactional-adapter-drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from 'src/database/schema';

export type DbTransactionAdapter = TransactionalAdapterDrizzleOrm<
  NodePgDatabase<typeof schema>
>;

export { Transactional };
