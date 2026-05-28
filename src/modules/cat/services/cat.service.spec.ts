import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { Cat } from '../entities/cat.entity';
import { CatService } from './cat.service';
import { CatRepository } from '../repositories/cat.repository';
import { CreateCatDto } from '../dto/inputs/create-cat.dto';
import { UpdateCatDto } from '../dto/inputs/update-cat.dto';
import { CatSortField, FindAllCatsDto } from '../dto/inputs/find-all-cats.dto';
import { EOrderBy } from 'src/common/enums/app.enum';
import { AppLogger } from 'src/core/logger/app-logger.service';

const mockCat = (): Cat => ({
  id: 'uuid-1',
  name: 'Whiskers',
  age: 3,
  breed: 'Persian',
  createdAt: new Date(),
  updatedAt: new Date(),
});

const catResponseDto = {
  id: 'uuid-1',
  name: 'Whiskers',
  age: 3,
  breed: 'Persian',
};

const mockQueryBuilder = {
  where: jest.fn().mockReturnThis(),
};

const mockAppLogger = () => ({
  forContext: jest.fn().mockReturnValue({
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
    verbose: jest.fn(),
  }),
});

const mockCatRepository = () => ({
  create: jest.fn(),
  save: jest.fn(),
  findOneBy: jest.fn(),
  remove: jest.fn(),
  createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
  _orderBy: jest.fn().mockReturnValue(mockQueryBuilder),
  parsePaginate: jest.fn(),
});

describe('CatService', () => {
  let service: CatService;
  let repository: ReturnType<typeof mockCatRepository>;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatService,
        { provide: AppLogger, useFactory: mockAppLogger },
        { provide: CatRepository, useFactory: mockCatRepository },
      ],
    }).compile();

    service = module.get<CatService>(CatService);
    repository = module.get(CatRepository);
  });

  describe('create()', () => {
    it('creates and returns a cat', async () => {
      const dto: CreateCatDto = { name: 'Whiskers', age: 3, breed: 'Persian' };
      const cat = mockCat();
      repository.create.mockReturnValue(cat);
      repository.save.mockResolvedValue(cat);

      const result = await service.create(dto);

      expect(repository.create).toHaveBeenCalledWith(dto);
      expect(repository.save).toHaveBeenCalledWith(cat);
      expect(result).toEqual(catResponseDto);
    });
  });

  describe('findAll()', () => {
    const baseQuery: FindAllCatsDto = {
      page: 1,
      perPage: 10,
      sortBy: CatSortField.CREATED_AT,
      sortOrder: EOrderBy.DESC,
    };

    const makePagination = (items: Cat[]) => ({
      items,
      total_items: items.length,
      item_count: items.length,
      items_per_page: 10,
      total_pages: 1,
      current_page: 1,
    });

    it('returns paginated cats with mapped response DTOs', async () => {
      const pagination = makePagination([mockCat()]);
      repository.parsePaginate.mockResolvedValue(pagination);

      const result = await service.findAll(baseQuery);

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('cat');
      expect(repository._orderBy).toHaveBeenCalledWith(
        'cat',
        CatSortField.CREATED_AT,
        EOrderBy.DESC,
        mockQueryBuilder,
      );
      expect(repository.parsePaginate).toHaveBeenCalledWith(mockQueryBuilder, {
        page: 1,
        limit: 10,
      });
      expect(result.items).toEqual([catResponseDto]);
      expect(result.total_items).toBe(1);
    });

    it('applies search filter when search is provided', async () => {
      const pagination = makePagination([mockCat()]);
      repository.parsePaginate.mockResolvedValue(pagination);

      await service.findAll({ ...baseQuery, search: 'whiskers' });

      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'cat.name ILIKE :search OR cat.breed ILIKE :search',
        { search: '%whiskers%' },
      );
    });

    it('skips search filter when search is not provided', async () => {
      const pagination = makePagination([]);
      repository.parsePaginate.mockResolvedValue(pagination);

      await service.findAll(baseQuery);

      expect(mockQueryBuilder.where).not.toHaveBeenCalled();
    });
  });

  describe('findOne()', () => {
    it('returns a cat by id', async () => {
      const cat = mockCat();
      repository.findOneBy.mockResolvedValue(cat);

      const result = await service.findOne('uuid-1');

      expect(repository.findOneBy).toHaveBeenCalledWith({ id: 'uuid-1' });
      expect(result).toEqual(catResponseDto);
    });

    it('throws NotFoundException when cat does not exist', async () => {
      repository.findOneBy.mockResolvedValue(null);

      await expect(service.findOne('uuid-missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update()', () => {
    it('updates and returns the cat', async () => {
      const cat = mockCat();
      const dto: UpdateCatDto = { name: 'Luna' };
      const updated = { ...cat, ...dto };

      repository.findOneBy.mockResolvedValue(cat);
      repository.save.mockResolvedValue(updated);

      const result = await service.update('uuid-1', dto);

      expect(repository.findOneBy).toHaveBeenCalledWith({ id: 'uuid-1' });
      expect(repository.save).toHaveBeenCalledWith({ ...cat, ...dto });
      expect(result).toEqual({ ...catResponseDto, name: 'Luna' });
    });

    it('throws NotFoundException when cat does not exist', async () => {
      repository.findOneBy.mockResolvedValue(null);

      await expect(service.update('uuid-missing', {})).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove()', () => {
    it('removes the cat', async () => {
      const cat = mockCat();
      repository.findOneBy.mockResolvedValue(cat);
      repository.remove.mockResolvedValue(undefined);

      await service.remove('uuid-1');

      expect(repository.findOneBy).toHaveBeenCalledWith({ id: 'uuid-1' });
      expect(repository.remove).toHaveBeenCalledWith(cat);
    });

    it('throws NotFoundException when cat does not exist', async () => {
      repository.findOneBy.mockResolvedValue(null);

      await expect(service.remove('uuid-missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
