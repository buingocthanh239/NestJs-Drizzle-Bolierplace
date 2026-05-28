import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { AxiosResponse } from 'axios';
import { HttpClientService } from './http-client.service';
import { ContextService } from '../context/context.service';
import { AppLogger } from '../logger/app-logger.service';

describe('HttpClientService', () => {
  let service: HttpClientService;
  let httpService: jest.Mocked<HttpService>;
  let contextService: jest.Mocked<ContextService>;

  const mockLogger = {
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  };

  const mockAxiosResponse = <T>(data: T): AxiosResponse<T> => ({
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {} as any,
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HttpClientService,
        {
          provide: HttpService,
          useValue: {
            get: jest.fn(),
            post: jest.fn(),
            put: jest.fn(),
            patch: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: ContextService,
          useValue: { getRequestId: jest.fn().mockReturnValue('req-123') },
        },
        {
          provide: AppLogger,
          useValue: { forContext: jest.fn().mockReturnValue(mockLogger) },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue({
              maskedFields: ['password', 'token', 'authorization'],
            }),
          },
        },
      ],
    }).compile();

    service = module.get<HttpClientService>(HttpClientService);
    httpService = module.get(HttpService);
    contextService = module.get(ContextService);
  });

  describe('get', () => {
    it('should call HttpService.get and return response data', async () => {
      const responseData = { id: 1, name: 'test' };
      httpService.get.mockReturnValue(of(mockAxiosResponse(responseData)));

      const result = await service.get<typeof responseData>(
        'http://api.example.com/test',
      );

      expect(result).toEqual(responseData);
      expect(httpService.get).toHaveBeenCalledWith(
        'http://api.example.com/test',
        expect.objectContaining({
          headers: expect.objectContaining({ 'x-request-id': 'req-123' }),
        }),
      );
    });

    it('should merge custom headers with request-id header', async () => {
      httpService.get.mockReturnValue(of(mockAxiosResponse({})));

      await service.get('http://api.example.com/test', {
        headers: { Authorization: 'Bearer token' },
      });

      expect(httpService.get).toHaveBeenCalledWith(
        'http://api.example.com/test',
        expect.objectContaining({
          headers: expect.objectContaining({
            'x-request-id': 'req-123',
            Authorization: 'Bearer token',
          }),
        }),
      );
    });

    it('should propagate errors from HttpService', async () => {
      const error = new Error('Network error');
      httpService.get.mockReturnValue(throwError(() => error));

      await expect(service.get('http://api.example.com/test')).rejects.toThrow(
        'Network error',
      );
    });
  });

  describe('post', () => {
    it('should call HttpService.post with body and return response data', async () => {
      const body = { name: 'new resource' };
      const responseData = { id: 2, ...body };
      httpService.post.mockReturnValue(of(mockAxiosResponse(responseData)));

      const result = await service.post<typeof responseData>(
        'http://api.example.com/test',
        body,
      );

      expect(result).toEqual(responseData);
      expect(httpService.post).toHaveBeenCalledWith(
        'http://api.example.com/test',
        body,
        expect.objectContaining({
          headers: expect.objectContaining({ 'x-request-id': 'req-123' }),
        }),
      );
    });
  });

  describe('put', () => {
    it('should call HttpService.put with body and return response data', async () => {
      const body = { name: 'updated' };
      const responseData = { id: 1, ...body };
      httpService.put.mockReturnValue(of(mockAxiosResponse(responseData)));

      const result = await service.put<typeof responseData>(
        'http://api.example.com/test/1',
        body,
      );

      expect(result).toEqual(responseData);
      expect(httpService.put).toHaveBeenCalledWith(
        'http://api.example.com/test/1',
        body,
        expect.objectContaining({
          headers: expect.objectContaining({ 'x-request-id': 'req-123' }),
        }),
      );
    });
  });

  describe('patch', () => {
    it('should call HttpService.patch with body and return response data', async () => {
      const body = { name: 'patched' };
      const responseData = { id: 1, ...body };
      httpService.patch.mockReturnValue(of(mockAxiosResponse(responseData)));

      const result = await service.patch<typeof responseData>(
        'http://api.example.com/test/1',
        body,
      );

      expect(result).toEqual(responseData);
    });
  });

  describe('delete', () => {
    it('should call HttpService.delete and return response data', async () => {
      httpService.delete.mockReturnValue(of(mockAxiosResponse(null)));

      const result = await service.delete('http://api.example.com/test/1');

      expect(result).toBeNull();
      expect(httpService.delete).toHaveBeenCalledWith(
        'http://api.example.com/test/1',
        expect.objectContaining({
          headers: expect.objectContaining({ 'x-request-id': 'req-123' }),
        }),
      );
    });

    it('should pass body as config.data when provided', async () => {
      const body = { reason: 'obsolete' };
      httpService.delete.mockReturnValue(of(mockAxiosResponse(null)));

      await service.delete('http://api.example.com/test/1', body);

      expect(httpService.delete).toHaveBeenCalledWith(
        'http://api.example.com/test/1',
        expect.objectContaining({ data: body }),
      );
    });

    it('should log body when provided', async () => {
      const body = { reason: 'obsolete' };
      httpService.delete.mockReturnValue(of(mockAxiosResponse(null)));

      await service.delete('http://api.example.com/test/1', body);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP request',
        expect.objectContaining({ method: 'DELETE', body }),
      );
    });
  });

  describe('logging', () => {
    it('should log request and response on success including response body', async () => {
      const responseData = { ok: true };
      httpService.get.mockReturnValue(of(mockAxiosResponse(responseData)));

      await service.get('http://api.example.com/test');

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP request',
        expect.objectContaining({
          method: 'GET',
          url: 'http://api.example.com/test',
        }),
      );
      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP response',
        expect.objectContaining({
          method: 'GET',
          url: 'http://api.example.com/test',
          status_code: 200,
          duration_ms: expect.any(Number),
          body: responseData,
        }),
      );
    });

    it('should log request body for POST', async () => {
      const body = { name: 'test' };
      httpService.post.mockReturnValue(of(mockAxiosResponse({})));

      await service.post('http://api.example.com/test', body);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP request',
        expect.objectContaining({ method: 'POST', body }),
      );
    });

    it('should log error with status_code, message, response body and duration on failure', async () => {
      const axiosError = Object.assign(new Error('Not Found'), {
        response: { status: 404, data: { error: 'resource not found' } },
      });
      httpService.get.mockReturnValue(throwError(() => axiosError));

      await expect(
        service.get('http://api.example.com/test'),
      ).rejects.toThrow();

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP error',
        axiosError,
        expect.objectContaining({
          method: 'GET',
          url: 'http://api.example.com/test',
          status_code: 404,
          message: 'Not Found',
          body: { error: 'resource not found' },
          duration_ms: expect.any(Number),
        }),
      );
    });

    it('should sanitize sensitive fields in error response body', async () => {
      const axiosError = Object.assign(new Error('Unauthorized'), {
        response: {
          status: 401,
          data: { token: 'leaked-token', detail: 'invalid' },
        },
      });
      httpService.get.mockReturnValue(throwError(() => axiosError));

      await expect(
        service.get('http://api.example.com/secure'),
      ).rejects.toThrow();

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP error',
        axiosError,
        expect.objectContaining({
          body: { token: '[REDACTED]', detail: 'invalid' },
        }),
      );
    });

    it('should log error without body when response has no data', async () => {
      const networkError = new Error('Network error');
      httpService.get.mockReturnValue(throwError(() => networkError));

      await expect(
        service.get('http://api.example.com/test'),
      ).rejects.toThrow();

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP error',
        networkError,
        expect.objectContaining({
          message: 'Network error',
          status_code: undefined,
        }),
      );
    });
  });

  describe('sanitize', () => {
    it('should redact sensitive fields in request body', async () => {
      const body = { username: 'user', password: 'secret123' };
      httpService.post.mockReturnValue(of(mockAxiosResponse({})));

      await service.post('http://api.example.com/login', body);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP request',
        expect.objectContaining({
          body: { username: 'user', password: '[REDACTED]' },
        }),
      );
    });

    it('should redact sensitive fields in response body', async () => {
      const responseData = { token: 'secret-token', userId: 1 };
      httpService.get.mockReturnValue(of(mockAxiosResponse(responseData)));

      await service.get('http://api.example.com/auth');

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP response',
        expect.objectContaining({
          body: { token: '[REDACTED]', userId: 1 },
        }),
      );
    });

    it('should redact nested sensitive fields', async () => {
      const body = {
        user: { name: 'john', password: 'secret' },
        action: 'login',
      };
      httpService.post.mockReturnValue(of(mockAxiosResponse({})));

      await service.post('http://api.example.com/login', body);

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP request',
        expect.objectContaining({
          body: {
            user: { name: 'john', password: '[REDACTED]' },
            action: 'login',
          },
        }),
      );
    });
  });

  describe('headers logging', () => {
    it('should log request headers', async () => {
      httpService.get.mockReturnValue(of(mockAxiosResponse({})));

      await service.get('http://api.example.com/test', {
        headers: { 'x-custom': 'value' },
      });

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP request',
        expect.objectContaining({
          headers: expect.objectContaining({ 'x-custom': 'value' }),
        }),
      );
    });

    it('should redact Authorization header in request', async () => {
      httpService.get.mockReturnValue(of(mockAxiosResponse({})));

      await service.get('http://api.example.com/test', {
        headers: { authorization: 'Bearer secret-token', 'x-custom': 'value' },
      });

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP request',
        expect.objectContaining({
          headers: expect.objectContaining({
            authorization: '[REDACTED]',
            'x-custom': 'value',
          }),
        }),
      );
    });

    it('should log response headers', async () => {
      const response = {
        ...mockAxiosResponse({}),
        headers: { 'content-type': 'application/json' },
      };
      httpService.get.mockReturnValue(of(response));

      await service.get('http://api.example.com/test');

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP response',
        expect.objectContaining({
          headers: expect.objectContaining({
            'content-type': 'application/json',
          }),
        }),
      );
    });

    it('should redact sensitive headers in response', async () => {
      const response = {
        ...mockAxiosResponse({}),
        headers: { token: 'abc123', 'content-type': 'application/json' },
      };
      httpService.get.mockReturnValue(of(response));

      await service.get('http://api.example.com/test');

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP response',
        expect.objectContaining({
          headers: expect.objectContaining({
            token: '[REDACTED]',
            'content-type': 'application/json',
          }),
        }),
      );
    });
  });

  describe('serviceName tracking', () => {
    it('should include serviceName in request log when provided', async () => {
      httpService.get.mockReturnValue(of(mockAxiosResponse({})));

      await service.get('http://api.example.com/test', {
        serviceName: 'UserService',
      });

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP request',
        expect.objectContaining({ service_name: 'UserService' }),
      );
    });

    it('should include serviceName in response log when provided', async () => {
      httpService.get.mockReturnValue(of(mockAxiosResponse({})));

      await service.get('http://api.example.com/test', {
        serviceName: 'PaymentService',
      });

      expect(mockLogger.log).toHaveBeenCalledWith(
        'HTTP response',
        expect.objectContaining({ service_name: 'PaymentService' }),
      );
    });

    it('should include serviceName in error log when provided', async () => {
      const error = Object.assign(new Error('Timeout'), {
        response: { status: 503 },
      });
      httpService.post.mockReturnValue(throwError(() => error));

      await expect(
        service.post(
          'http://api.example.com/test',
          {},
          { serviceName: 'OrderService' },
        ),
      ).rejects.toThrow();

      expect(mockLogger.error).toHaveBeenCalledWith(
        'HTTP error',
        error,
        expect.objectContaining({ service_name: 'OrderService' }),
      );
    });

    it('should omit service_name from log when not provided', async () => {
      httpService.get.mockReturnValue(of(mockAxiosResponse({})));

      await service.get('http://api.example.com/test');

      const requestLogCall = mockLogger.log.mock.calls.find(
        ([msg]) => msg === 'HTTP request',
      );
      expect(requestLogCall?.[1]).not.toHaveProperty('service_name');
    });
  });

  describe('request-id propagation', () => {
    it('should use request-id from ContextService', async () => {
      contextService.getRequestId.mockReturnValue('custom-req-id');
      httpService.get.mockReturnValue(of(mockAxiosResponse({})));

      await service.get('http://api.example.com/test');

      expect(httpService.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({ 'x-request-id': 'custom-req-id' }),
        }),
      );
    });
  });
});
