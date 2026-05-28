import { Global, Module } from '@nestjs/common';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppLogger } from './app-logger.service';
import { AllConfigType } from 'src/config/config.type';
import {
  HEADER_REQUEST_ID,
  HEADER_USER_AGENT,
} from 'src/common/constants/app.constant';
import {
  STL_TRACK_END_REQUEST,
  STL_TRACK_START_REQUEST,
} from 'src/common/constants/track.const';
import { sanitizeBody } from './utils/sanitize-body';

@Global()
@Module({
  imports: [
    PinoLoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AllConfigType>) => {
        const appConfig = configService.getOrThrow('app', { infer: true });
        const isProduction = appConfig.nodeEnv === 'production';
        const sensitiveKeys = appConfig.maskedFields.map((k) =>
          k.toLowerCase(),
        );

        return {
          pinoHttp: {
            level: appConfig.logLevel,
            genReqId: (req) =>
              (req.headers[HEADER_REQUEST_ID] as string) ?? crypto.randomUUID(),
            customProps: (req) => ({ request_id: req.id }),
            customReceivedMessage: () => 'request received',
            customReceivedObject: (req) => ({
              type: STL_TRACK_START_REQUEST,
              method: req.method,
              path: (req as any).path ?? req.url?.split('?')[0],
              ip: req.socket?.remoteAddress,
              user_agent: req.headers[HEADER_USER_AGENT],
              body_request: sanitizeBody((req as any)?.body, sensitiveKeys),
            }),
            customSuccessMessage: () => 'request completed',
            customSuccessObject: (req, res, responseTime) => ({
              type: STL_TRACK_END_REQUEST,
              method: req.method,
              path: (req as any).path ?? req.url?.split('?')[0],
              res_status_code: res.statusCode,
              duration_ms: responseTime?.responseTime,
              body_response: sanitizeBody(
                (req as any)?.responseBody,
                sensitiveKeys,
              ),
              req,
            }),
            customErrorMessage: (_req, _res, err) =>
              `request errored: ${err.message}`,
            customErrorObject: (req, res, err, responseTime) => ({
              type: STL_TRACK_END_REQUEST,
              method: req.method,
              path: (req as any).path ?? req.url?.split('?')[0],
              res_status_code: res.statusCode,
              duration_ms: responseTime?.responseTime,
              body_response: sanitizeBody(
                (req as any)?.responseBody,
                sensitiveKeys,
              ),
            }),
            serializers: {
              req: () => undefined,
              res: () => undefined,
            },
            redact: {
              paths: ['req.headers.authorization'],
              censor: '[REDACTED]',
            },
            transport: isProduction
              ? undefined
              : {
                  target: 'pino-pretty',
                  options: {
                    colorize: true,
                    translateTime: 'SYS:HH:MM:ss',
                    ignore: 'pid,hostname,context',
                    messageFormat: '{if context}[33m[{context}][39m {end}{msg}',
                    customColors:
                      'trace:magenta,debug:blue,info:green,warn:yellow,error:red,fatal:bgRed',
                    errorLikeObjectKeys: ['err', 'error'],
                  },
                },
          },
        };
      },
    }),
  ],
  providers: [AppLogger],
  exports: [AppLogger],
})
export class LoggerModule {}
