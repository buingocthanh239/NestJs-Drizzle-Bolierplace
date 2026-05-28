import { IsString } from 'class-validator';
import { registerAs } from '@nestjs/config';

import { DatabaseConfig } from './database.config.type';
import validateConfig from 'src/common/utils/validate-config';

class EnvironmentVariablesValidator {
  @IsString()
  DATABASE_URL: string;
}

export default registerAs<DatabaseConfig>('database', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  return {
    url: process.env.DATABASE_URL,
  };
});
