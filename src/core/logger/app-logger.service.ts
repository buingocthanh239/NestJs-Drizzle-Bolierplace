import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

export class ContextLogger {
  constructor(
    private readonly logger: PinoLogger,
    private readonly context: string,
  ) {}

  log(message: string, ctx?: Record<string, unknown>): void {
    this.logger.info({ context: this.context, ...(ctx ?? {}) }, message);
  }

  error(
    message: string,
    error?: Error | unknown,
    ctx?: Record<string, unknown>,
  ): void {
    this.logger.error(
      {
        context: this.context,
        ...(error ? { err: error } : {}),
        ...(ctx ?? {}),
      },
      message,
    );
  }

  warn(message: string, ctx?: Record<string, unknown>): void {
    this.logger.warn({ context: this.context, ...(ctx ?? {}) }, message);
  }

  debug(message: string, ctx?: Record<string, unknown>): void {
    this.logger.debug({ context: this.context, ...(ctx ?? {}) }, message);
  }

  verbose(message: string, ctx?: Record<string, unknown>): void {
    this.logger.trace({ context: this.context, ...(ctx ?? {}) }, message);
  }
}

@Injectable()
export class AppLogger {
  constructor(
    @InjectPinoLogger(AppLogger.name)
    private readonly logger: PinoLogger,
  ) {}

  forContext(context: string): ContextLogger {
    return new ContextLogger(this.logger, context);
  }

  log(message: string, context?: Record<string, unknown>): void {
    this.logger.info(context ?? {}, message);
  }

  error(
    message: string,
    error?: Error | unknown,
    context?: Record<string, unknown>,
  ): void {
    this.logger.error(
      { ...(error ? { err: error } : {}), ...(context ?? {}) },
      message,
    );
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.logger.warn(context ?? {}, message);
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.logger.debug(context ?? {}, message);
  }

  verbose(message: string, context?: Record<string, unknown>): void {
    this.logger.trace(context ?? {}, message);
  }
}
