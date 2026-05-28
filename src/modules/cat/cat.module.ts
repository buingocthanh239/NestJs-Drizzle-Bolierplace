import { Module } from '@nestjs/common';
import { CatController } from './controllers/cat.controller';
import { CatService } from './services/cat.service';
import { CatRepository } from './repositories/cat.repository';

@Module({
  controllers: [CatController],
  providers: [CatService, CatRepository],
})
export class CatModule {}
