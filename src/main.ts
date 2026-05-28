import { NestFactory } from '@nestjs/core';
import { urlencoded, json } from 'express';
import { ValidationPipe } from '@nestjs/common';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import { ConfigService } from '@nestjs/config';

import { TimeoutInterceptor } from './core/interceptors/timeout.interceptor';
import { configSwagger } from './config/api-docs/api-docs.config';
import { AllConfigType } from './config/config.type';
import { AppModule } from './app.module';

import { corsConfig } from './config/cors/cors.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  app.use(helmet());

  // logger
  app.useLogger(app.get(Logger));

  // get app config
  const configService = app.get(ConfigService<AllConfigType>);
  const appConfig = configService.getOrThrow('app', {
    infer: true,
  });

  // CORS configuration
  app.enableCors(corsConfig(appConfig));

  app.setGlobalPrefix('api');

  // validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      forbidNonWhitelisted: true,
      whitelist: true,
    }),
  );

  //global interceptors
  app.useGlobalInterceptors(new TimeoutInterceptor());

  // body limit
  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ extended: true, limit: '10mb' }));

  // swagger configuration for development and staging environments
  configSwagger(app);

  await app.listen(appConfig.port);
}
bootstrap();
