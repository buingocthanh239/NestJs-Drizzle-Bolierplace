import { Test } from '@nestjs/testing';
import { AppLogger, ContextLogger } from './app-logger.service';
import { getLoggerToken } from 'nestjs-pino';

const mockPinoMethods = () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
  trace: jest.fn(),
});

describe('AppLogger', () => {
  let appLogger: AppLogger;
  let pinoLogger: ReturnType<typeof mockPinoMethods>;

  beforeEach(async () => {
    pinoLogger = mockPinoMethods();

    const module = await Test.createTestingModule({
      providers: [
        AppLogger,
        { provide: getLoggerToken(AppLogger.name), useValue: pinoLogger },
      ],
    }).compile();

    appLogger = module.get<AppLogger>(AppLogger);
  });

  describe('log()', () => {
    it('calls pinoLogger.info with context and message', () => {
      appLogger.log('user created', { userId: '123' });
      expect(pinoLogger.info).toHaveBeenCalledWith(
        { userId: '123' },
        'user created',
      );
    });

    it('calls pinoLogger.info with empty object when no context', () => {
      appLogger.log('simple message');
      expect(pinoLogger.info).toHaveBeenCalledWith({}, 'simple message');
    });
  });

  describe('error()', () => {
    it('calls pinoLogger.error with err and context', () => {
      const err = new Error('payment failed');
      appLogger.error('error occurred', err, { orderId: 'abc' });
      expect(pinoLogger.error).toHaveBeenCalledWith(
        { err, orderId: 'abc' },
        'error occurred',
      );
    });

    it('calls pinoLogger.error with empty object when no error or context', () => {
      appLogger.error('something went wrong');
      expect(pinoLogger.error).toHaveBeenCalledWith({}, 'something went wrong');
    });
  });

  describe('warn()', () => {
    it('calls pinoLogger.warn with context and message', () => {
      appLogger.warn('rate limit approaching', { remaining: 10 });
      expect(pinoLogger.warn).toHaveBeenCalledWith(
        { remaining: 10 },
        'rate limit approaching',
      );
    });
  });

  describe('debug()', () => {
    it('calls pinoLogger.debug with context and message', () => {
      appLogger.debug('cache miss', { key: 'user:123' });
      expect(pinoLogger.debug).toHaveBeenCalledWith(
        { key: 'user:123' },
        'cache miss',
      );
    });
  });

  describe('verbose()', () => {
    it('calls pinoLogger.trace with context and message', () => {
      appLogger.verbose('trace event', { detail: 'x' });
      expect(pinoLogger.trace).toHaveBeenCalledWith(
        { detail: 'x' },
        'trace event',
      );
    });
  });

  describe('forContext()', () => {
    it('returns a ContextLogger instance', () => {
      expect(appLogger.forContext('UserService')).toBeInstanceOf(ContextLogger);
    });
  });
});

describe('ContextLogger', () => {
  let contextLogger: ContextLogger;
  let pinoLogger: ReturnType<typeof mockPinoMethods>;

  beforeEach(() => {
    pinoLogger = mockPinoMethods();
    contextLogger = new ContextLogger(pinoLogger as any, 'UserService');
  });

  it('log() includes context field', () => {
    contextLogger.log('msg', { userId: '1' });
    expect(pinoLogger.info).toHaveBeenCalledWith(
      { context: 'UserService', userId: '1' },
      'msg',
    );
  });

  it('error() includes context and err fields', () => {
    const err = new Error('fail');
    contextLogger.error('err msg', err, { orderId: '2' });
    expect(pinoLogger.error).toHaveBeenCalledWith(
      { context: 'UserService', err, orderId: '2' },
      'err msg',
    );
  });

  it('warn() includes context field', () => {
    contextLogger.warn('warn msg', { key: 'v' });
    expect(pinoLogger.warn).toHaveBeenCalledWith(
      { context: 'UserService', key: 'v' },
      'warn msg',
    );
  });

  it('debug() includes context field', () => {
    contextLogger.debug('debug msg');
    expect(pinoLogger.debug).toHaveBeenCalledWith(
      { context: 'UserService' },
      'debug msg',
    );
  });

  it('verbose() includes context field', () => {
    contextLogger.verbose('verbose msg');
    expect(pinoLogger.trace).toHaveBeenCalledWith(
      { context: 'UserService' },
      'verbose msg',
    );
  });
});
