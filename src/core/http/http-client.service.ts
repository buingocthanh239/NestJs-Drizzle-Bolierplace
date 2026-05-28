import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { AxiosRequestConfig, AxiosResponse } from 'axios';
import { Observable, firstValueFrom } from 'rxjs';
import { AppLogger } from '../logger/app-logger.service';
import { ContextService } from '../context/context.service';
import { sanitizeBody } from '../logger/utils/sanitize-body';
import { AllConfigType } from 'src/config/config.type';
import {
  STL_TRACK_END_HTTP_CLIENT_REQUEST,
  STL_TRACK_HTTP_CLIENT_REQUEST_ERROR,
  STL_TRACK_START_HTTP_CLIENT_REQUEST,
} from 'src/common/constants/track.const';

export type HttpClientConfig = AxiosRequestConfig & { serviceName?: string };

@Injectable()
export class HttpClientService {
  private logger: ReturnType<AppLogger['forContext']>;
  private readonly sensitiveKeys: string[];

  constructor(
    private readonly httpService: HttpService,
    private readonly contextService: ContextService,
    private readonly appLogger: AppLogger,
    private readonly configService: ConfigService<AllConfigType>,
  ) {
    this.logger = this.appLogger.forContext(HttpClientService.name);
    const appConfig = this.configService.get('app', { infer: true });
    this.sensitiveKeys = (appConfig?.maskedFields ?? []).map((k) =>
      k.toLowerCase(),
    );
  }

  async get<T>(url: string, config?: HttpClientConfig): Promise<T> {
    const mergedConfig = this.mergeConfig(config);
    return this.execute('GET', url, mergedConfig, () =>
      this.httpService.get<T>(url, mergedConfig),
    );
  }

  async post<T, D = unknown>(
    url: string,
    body?: D,
    config?: HttpClientConfig,
  ): Promise<T> {
    const mergedConfig = this.mergeConfig(config);
    return this.execute(
      'POST',
      url,
      mergedConfig,
      () => this.httpService.post<T>(url, body, mergedConfig),
      body,
    );
  }

  async put<T, D = unknown>(
    url: string,
    body?: D,
    config?: HttpClientConfig,
  ): Promise<T> {
    const mergedConfig = this.mergeConfig(config);
    return this.execute(
      'PUT',
      url,
      mergedConfig,
      () => this.httpService.put<T>(url, body, mergedConfig),
      body,
    );
  }

  async patch<T, D = unknown>(
    url: string,
    body?: D,
    config?: HttpClientConfig,
  ): Promise<T> {
    const mergedConfig = this.mergeConfig(config);
    return this.execute(
      'PATCH',
      url,
      mergedConfig,
      () => this.httpService.patch<T>(url, body, mergedConfig),
      body,
    );
  }

  async delete<T, D = unknown>(
    url: string,
    body?: D,
    config?: HttpClientConfig,
  ): Promise<T> {
    const mergedConfig = {
      ...this.mergeConfig(config),
      ...(body !== undefined && { data: body }),
    };
    return this.execute(
      'DELETE',
      url,
      mergedConfig,
      () => this.httpService.delete<T>(url, mergedConfig),
      body,
    );
  }

  private async execute<T, D = unknown>(
    method: string,
    url: string,
    requestConfig: HttpClientConfig,
    call: () => Observable<AxiosResponse<T>>,
    body?: D,
  ): Promise<T> {
    const { serviceName, ...axiosConfig } = requestConfig;
    const serviceCtx = serviceName ? { service_name: serviceName } : {};
    const start = Date.now();

    this.logger.log('HTTP request', {
      type: STL_TRACK_START_HTTP_CLIENT_REQUEST,
      method,
      url,
      ...serviceCtx,
      headers: sanitizeBody(axiosConfig.headers ?? {}, this.sensitiveKeys),
      ...(body !== undefined && {
        body: sanitizeBody(body, this.sensitiveKeys),
      }),
    });

    try {
      const response = await firstValueFrom(call());
      this.logger.log('HTTP response', {
        type: STL_TRACK_END_HTTP_CLIENT_REQUEST,
        method,
        url,
        ...serviceCtx,
        status_code: response.status,
        duration_ms: Date.now() - start,
        headers: sanitizeBody(response.headers ?? {}, this.sensitiveKeys),
        body: sanitizeBody(response.data, this.sensitiveKeys),
      });
      return response.data;
    } catch (error) {
      const errResponse = (error as any)?.response;
      this.logger.error('HTTP error', error, {
        type: STL_TRACK_HTTP_CLIENT_REQUEST_ERROR,
        method,
        url,
        ...serviceCtx,
        status_code: errResponse?.status,
        message: (error as Error)?.message,
        ...(errResponse?.data !== undefined && {
          body: sanitizeBody(errResponse.data, this.sensitiveKeys),
        }),
        duration_ms: Date.now() - start,
      });
      throw error;
    }
  }

  private mergeConfig(config?: HttpClientConfig): HttpClientConfig {
    const requestId = this.contextService.getRequestId();
    return {
      ...config,
      headers: {
        ...config?.headers,
        'x-request-id': requestId,
      },
    };
  }
}
