import { applyDecorators } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiExtraModels,
  ApiOperation,
  getSchemaPath,
} from '@nestjs/swagger';
import { CustomApiResponse } from '../type';
import { SuccessResponse } from 'src/common/base/response';

export function CustomApiSuccessResponse(args: CustomApiResponse) {
  return applyDecorators(
    args?.dataModel
      ? ApiExtraModels(SuccessResponse, args?.dataModel)
      : ApiExtraModels(SuccessResponse),
    ApiCreatedResponse({
      description: args.description ?? 'api created response',
      schema: {
        allOf: [
          { $ref: getSchemaPath(SuccessResponse) },
          {
            properties: {
              data: args?.dataModel
                ? { $ref: getSchemaPath(args.dataModel) }
                : {},
            },
          },
        ],
      },
    }),
    args?.summary ? ApiOperation({ summary: args.summary }) : undefined,
  );
}
