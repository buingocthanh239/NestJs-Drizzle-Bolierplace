import { Injectable, NotFoundException } from '@nestjs/common';
import { CatRepository } from '../repositories/cat.repository';
import { CreateCatDto } from '../dto/inputs/create-cat.dto';
import { FindAllCatsDto } from '../dto/inputs/find-all-cats.dto';
import { CatResponseDto } from '../dto/outputs/cat.response.dto';
import { PaginationDataResponse } from 'src/common/base/response';
import { UpdateCatDto } from '../dto/inputs/update-cat.dto';
import { AppLogger } from 'src/core/logger/app-logger.service';
import { CAT_NOT_FOUND } from 'src/common/errors/message.error';

@Injectable()
export class CatService {
  private logger: ReturnType<AppLogger['forContext']>;

  constructor(
    private readonly appLogger: AppLogger,
    private readonly catRepository: CatRepository,
  ) {
    this.logger = this.appLogger.forContext(CatService.name);
  }

  async create(createCatDto: CreateCatDto): Promise<CatResponseDto> {
    const cat = await this.catRepository.create(createCatDto);
    return CatResponseDto.fromEntity(cat);
  }

  async findAll(
    query: FindAllCatsDto,
  ): Promise<PaginationDataResponse<CatResponseDto>> {
    const pagination = await this.catRepository.findAllPaginated(query);
    return {
      ...pagination,
      items: CatResponseDto.fromEntities(pagination.items),
    };
  }

  async findOne(id: string): Promise<CatResponseDto> {
    const cat = await this.catRepository.findById(id);
    if (!cat) {
      throw new NotFoundException(CAT_NOT_FOUND(id));
    }
    return CatResponseDto.fromEntity(cat);
  }

  async update(
    id: string,
    updateCatDto: UpdateCatDto,
  ): Promise<CatResponseDto> {
    const exists = await this.catRepository.findById(id);
    if (!exists) {
      throw new NotFoundException(CAT_NOT_FOUND(id));
    }
    const cat = await this.catRepository.update(id, updateCatDto);
    return CatResponseDto.fromEntity(cat);
  }

  async remove(id: string): Promise<void> {
    const exists = await this.catRepository.findById(id);
    if (!exists) {
      throw new NotFoundException(CAT_NOT_FOUND(id));
    }
    await this.catRepository.deleteById(id);
  }
}
