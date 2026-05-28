import { Global, Module } from '@nestjs/common';
import { ClsModule } from 'nestjs-cls';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterDrizzleOrm } from '@nestjs-cls/transactional-adapter-drizzle-orm';
import { ContextService } from './context.service';
import { DrizzleModule } from 'src/database/drizzle.module';
import { DrizzleAsyncProvider } from 'src/database/drizzle.provider';

@Global()
@Module({
  imports: [
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        generateId: true,
        // req.id is set by pino-http before this middleware runs
        idGenerator: (req: any) => req.id ?? req.headers['x-request-id'],
      },

      plugins: [
        new ClsPluginTransactional({
          imports: [DrizzleModule],
          adapter: new TransactionalAdapterDrizzleOrm({
            drizzleInstanceToken: DrizzleAsyncProvider,
          }),
        }),
      ],
    }),
  ],
  providers: [ContextService],
  exports: [ContextService],
})
export class ContextModule {}
