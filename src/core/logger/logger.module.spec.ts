import { Test } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from './logger.module';
import { AppLogger } from './app-logger.service';
import appConfig from 'src/config/app/app.config';

describe('LoggerModule', () => {
  it('should provide AppLogger', async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ load: [appConfig] }), LoggerModule],
    }).compile();

    const logger = module.get(AppLogger);
    expect(logger).toBeDefined();
  });
});
