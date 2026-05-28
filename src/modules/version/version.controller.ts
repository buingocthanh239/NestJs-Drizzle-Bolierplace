import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { Public } from 'src/core/guards/public.guard';
import { AllConfigType } from 'src/config/config.type';

@ApiTags('version')
@Controller('v1/version')
export class VersionController {
  constructor(private readonly configService: ConfigService<AllConfigType>) {}

  @Get()
  @Public()
  getVersion() {
    return {
      version: this.configService.getOrThrow('app.version', { infer: true }),
    };
  }
}
