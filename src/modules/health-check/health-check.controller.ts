import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from 'src/core/guards/public.guard';

@ApiTags('HEALTH CHECK')
@Controller('v1/health-check')
export class HealthCheckController {
  @Get()
  @Public()
  findAll() {
    return;
  }
}
