import { ApiProperty } from '@nestjs/swagger';

export class BaseResponse {
  @ApiProperty({
    description: 'Indicates whether the request was successful',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'HTTP status code of the response',
    example: 200,
  })
  status_code: number;

  @ApiProperty({
    description: 'Unique identifier of the request for tracing',
    example: 'req-uuid-1234',
  })
  request_id: string;

  @ApiProperty({
    description: 'List of messages describing the result',
    example: ['ok'],
  })
  messages: string[];
}

export class ErrorResponse extends BaseResponse {
  @ApiProperty({
    description: 'The request path that caused the error',
    example: '/api/v1/resource',
  })
  path: string;
}

export class SuccessResponse<T> extends BaseResponse {
  @ApiProperty({ description: 'The response payload' })
  data: T;
}

export class PaginationDataResponse<T> {
  @ApiProperty({
    description: 'List of items in the current page',
    isArray: true,
  })
  items: T[];

  @ApiProperty({
    description: 'Total number of items across all pages',
    example: 100,
  })
  total_items: number;

  @ApiProperty({
    description: 'Number of items in the current page',
    example: 10,
  })
  item_count: number;

  @ApiProperty({ description: 'Maximum number of items per page', example: 10 })
  items_per_page: number;

  @ApiProperty({ description: 'Total number of pages', example: 10 })
  total_pages: number;

  @ApiProperty({ description: 'Current page number (1-based)', example: 1 })
  current_page: number;
}
