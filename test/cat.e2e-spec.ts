import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { CatController } from '../src/modules/cat/controllers/cat.controller';
import { CatService } from 'src/modules/cat/services/cat.service';

const CAT_ID = '123e4567-e89b-12d3-a456-426614174000';

const mockCat = {
  id: CAT_ID,
  name: 'Whiskers',
  age: 3,
  breed: 'Persian',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockCatService = {
  create: jest.fn().mockResolvedValue(mockCat),
  findAll: jest.fn().mockResolvedValue([mockCat]),
  findOne: jest.fn().mockResolvedValue(mockCat),
  update: jest.fn().mockResolvedValue({ ...mockCat, name: 'Luna' }),
  remove: jest.fn().mockResolvedValue(undefined),
};

describe('CatController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [CatController],
      providers: [{ provide: CatService, useValue: mockCatService }],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockCatService.create.mockResolvedValue(mockCat);
    mockCatService.findAll.mockResolvedValue([mockCat]);
    mockCatService.findOne.mockResolvedValue(mockCat);
    mockCatService.update.mockResolvedValue({ ...mockCat, name: 'Luna' });
    mockCatService.remove.mockResolvedValue(undefined);
  });

  describe('POST /cats', () => {
    it('creates a cat and returns 201', () => {
      return request(app.getHttpServer())
        .post('/cats')
        .send({ name: 'Whiskers', age: 3, breed: 'Persian' })
        .expect(201)
        .expect((res) => {
          expect(res.body.id).toBe(mockCat.id);
          expect(res.body.name).toBe(mockCat.name);
        });
    });

    it('returns 400 when body is invalid', () => {
      return request(app.getHttpServer())
        .post('/cats')
        .send({ name: 'Whiskers' })
        .expect(400);
    });
  });

  describe('GET /cats', () => {
    it('returns all cats', () => {
      return request(app.getHttpServer())
        .get('/cats')
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body).toHaveLength(1);
        });
    });
  });

  describe('GET /cats/:id', () => {
    it('returns a cat by id', () => {
      return request(app.getHttpServer())
        .get(`/cats/${CAT_ID}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(mockCat.id);
        });
    });

    it('returns 400 for an invalid uuid', () => {
      return request(app.getHttpServer()).get('/cats/not-a-uuid').expect(400);
    });
  });

  describe('PATCH /cats/:id', () => {
    it('updates a cat and returns 200', () => {
      return request(app.getHttpServer())
        .patch(`/cats/${CAT_ID}`)
        .send({ name: 'Luna' })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('Luna');
        });
    });
  });

  describe('DELETE /cats/:id', () => {
    it('deletes a cat and returns 204', () => {
      return request(app.getHttpServer()).delete(`/cats/${CAT_ID}`).expect(204);
    });
  });
});
