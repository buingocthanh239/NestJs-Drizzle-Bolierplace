import { applyDecorators } from '@nestjs/common';
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  getSchemaPath,
} from '@nestjs/swagger';
import { CustomApiResponse } from '../type';
import {
  PaginationDataResponse,
  SuccessResponse,
} from 'src/common/base/response';

export function CustomApiPaginationResponse(args: CustomApiResponse) {
  return applyDecorators(
    args?.dataModel
      ? ApiExtraModels(SuccessResponse, PaginationDataResponse, args.dataModel)
      : ApiExtraModels(SuccessResponse, PaginationDataResponse),
    ApiOkResponse({
      description: args.description ?? 'api paginated response',
      schema: {
        allOf: [
          { $ref: getSchemaPath(SuccessResponse) },
          {
            properties: {
              data: {
                allOf: [
                  { $ref: getSchemaPath(PaginationDataResponse) },
                  {
                    properties: {
                      items: {
                        type: 'array',
                        items: args?.dataModel
                          ? { $ref: getSchemaPath(args.dataModel) }
                          : {},
                      },
                    },
                  },
                ],
              },
            },
          },
        ],
      },
    }),
    args?.summary ? ApiOperation({ summary: args.summary }) : undefined,
  );
}
