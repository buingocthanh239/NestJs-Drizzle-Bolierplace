import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ContextService } from '../context/context.service';
import { SuccessResponse } from 'src/common/base/response';

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, SuccessResponse<T>>
{
  constructor(private readonly ctx: ContextService) {}
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<SuccessResponse<T>> {
    const requestId = this.ctx.getRequestId();
    const req = context.switchToHttp().getRequest();
    return next.handle().pipe(
      map((data) => {
        const response: SuccessResponse<T> = {
          success: true,
          status_code: context.switchToHttp().getResponse().statusCode,
          request_id: requestId,
          messages: Array.isArray(data?.message)
            ? data.message
            : [data?.message || 'ok'],
          data: data || {},
        };
        req['responseBody'] = response;
        return response;
      }),
    );
  }
}
