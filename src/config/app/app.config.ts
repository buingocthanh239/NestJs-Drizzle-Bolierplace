import { registerAs } from '@nestjs/config';
import { version as pkgVersion } from '../../../package.json';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import validateConfig from 'src/common/utils/validate-config';
import { AppConfig } from 'src/config/app/app-config.type';

enum Environment {
  Local = 'local',
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

enum LogLevel {
  Trace = 'trace',
  Debug = 'debug',
  Info = 'info',
  Warn = 'warn',
  Error = 'error',
  Fatal = 'fatal',
}

class EnvironmentVariablesValidator {
  @IsEnum(Environment)
  @IsOptional()
  NODE_ENV: Environment;

  @IsInt()
  @Min(0)
  @Max(65535)
  @IsOptional()
  APP_PORT: number;

  @IsString()
  @IsOptional()
  APP_NAME: string;

  @IsString()
  @IsOptional()
  ALLOWED_ORIGINS: string;

  @IsBoolean()
  @IsOptional()
  IDEMPOTENCY_ENABLED: boolean;

  @IsString()
  @IsOptional()
  MASKED_FIELDS: string;

  @IsEnum(LogLevel)
  @IsOptional()
  LOG_LEVEL: LogLevel;

  @IsString()
  @IsOptional()
  APP_VERSION: string;
}

export default registerAs<AppConfig>('app', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    name: process.env.APP_NAME || 'app',
    port: process.env.APP_PORT
      ? parseInt(process.env.APP_PORT, 10)
      : process.env.PORT
      ? parseInt(process.env.PORT, 10)
      : 3000,
    allowedOrigins: process.env.ALLOWED_ORIGINS?.split(',') || [],
    idempotencyEnabled: process.env.IDEMPOTENCY_ENABLED === 'true',
    maskedFields: process.env.MASKED_FIELDS
      ? process.env.MASKED_FIELDS.split(',')
      : [],
    logLevel:
      process.env.LOG_LEVEL ||
      ((process.env.NODE_ENV === 'production' ? 'info' : 'debug') as LogLevel),
    version: process.env.APP_VERSION || pkgVersion,
  };
});
