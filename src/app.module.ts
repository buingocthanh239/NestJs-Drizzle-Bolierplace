import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { VersionHeaderMiddleware } from './core/middlewares/version-header.middleware';

import { CheckHealthModule } from './modules/health-check/health-check.module';
import { CatModule } from './modules/cat/cat.module';
import { ConfigModule } from '@nestjs/config';
import appConfig from './config/app/app.config';
import databaseConfig from './config/database/database.config';

import { ContextModule } from './core/context/context.module';
import { HttpClientModule } from './core/http/http-client.module';
import { HttpExceptionFilter } from './core/filters/http-exception.filter';
import { TransformInterceptor } from './core/interceptors/transform.interceptor';
import { LoggerModule } from './core/logger/logger.module';
import { VersionModule } from './modules/version/version.module';
import { DrizzleModule } from './database/drizzle.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig],
      envFilePath: [`.env.${process.env.NODE_ENV || 'development'}`, '.env'],
    }),
    DrizzleModule,
    ContextModule,
    LoggerModule,
    HttpClientModule,
    CheckHealthModule,
    VersionModule,

    //  api module
    CatModule,
  ],
  providers: [
    {
      provide: 'APP_FILTER',
      useClass: HttpExceptionFilter,
    },
    {
      provide: 'APP_INTERCEPTOR',
      useClass: TransformInterceptor,
    },
  ],
  controllers: [],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(VersionHeaderMiddleware).forRoutes('*');
  }
}
