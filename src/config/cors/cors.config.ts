import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import { AppConfig } from '../app/app-config.type';
import { HEADER_BACKEND_VERSION } from 'src/common/constants/app.constant';

export const corsConfig: (appConfig: AppConfig) => CorsOptions = (
  appConfig: AppConfig,
) => ({
  origin: (
    origin: string,
    callback: (err: Error | null, success: boolean) => void,
  ) => {
    if (!origin) {
      return callback(null, true);
    }

    if (appConfig.allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    if (
      appConfig.nodeEnv === 'development' &&
      origin.match(/^https?:\/\/localhost(:\d+)?$/)
    ) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'x-custom-lang',
    'X-Requested-With',
    'Accept',
    'Origin',
  ],
  exposedHeaders: [HEADER_BACKEND_VERSION],
  maxAge: 86400,
});
