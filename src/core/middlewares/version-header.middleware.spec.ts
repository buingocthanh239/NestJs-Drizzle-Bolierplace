import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { VersionHeaderMiddleware } from './version-header.middleware';
import { HEADER_BACKEND_VERSION } from 'src/common/constants/app.constant';

describe('VersionHeaderMiddleware', () => {
  let middleware: VersionHeaderMiddleware;
  let configService: ConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VersionHeaderMiddleware,
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('1.2.3') },
        },
      ],
    }).compile();

    middleware = module.get<VersionHeaderMiddleware>(VersionHeaderMiddleware);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('sets X-Backend-Version header from config', () => {
    const req = {} as any;
    const res = { setHeader: jest.fn() } as any;
    const next = jest.fn();

    middleware.use(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith(HEADER_BACKEND_VERSION, '1.2.3');
    expect(next).toHaveBeenCalled();
  });

  it('falls back to package.json version when config returns undefined', () => {
    jest.spyOn(configService, 'get').mockReturnValue(undefined);
    const req = {} as any;
    const res = { setHeader: jest.fn() } as any;
    const next = jest.fn();

    middleware.use(req, res, next);

    expect(res.setHeader).toHaveBeenCalledWith(
      HEADER_BACKEND_VERSION,
      expect.any(String),
    );
    expect(next).toHaveBeenCalled();
  });
});
