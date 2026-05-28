import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { ConfigService } from '@nestjs/config';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema/cat.schema';
import { DatabaseConfig } from 'src/config/database/database.config.type';
import { Inject } from '@nestjs/common';

export const DrizzleAsyncProvider = 'DrizzleAsyncProvider';

export const InjectDb = () => Inject(DrizzleAsyncProvider);

export const drizzleProvider = [
  {
    provide: DrizzleAsyncProvider,
    inject: [ConfigService],
    useFactory: async (configService: ConfigService) => {
      const dbConfig = configService.get<DatabaseConfig>('database');
      const url = dbConfig?.url ?? process.env.DATABASE_URL ?? '';
      const pool = new Pool({ connectionString: url });
      return drizzle(pool, { schema }) as NodePgDatabase<typeof schema>;
    },
  },
];
