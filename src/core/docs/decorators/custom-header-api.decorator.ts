import { applyDecorators } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { HEADER_ADJUST_ID } from 'src/common/constants/app.constant';

export function CustomHeaderApi() {
  return applyDecorators(
    ApiHeader({
      name: HEADER_ADJUST_ID,
      required: true,
      description:
        'Unique identifier of adjust for tracking user acquisition and behavior',
      schema: { type: 'string', example: 'user-uuid-1234' },
    }),
  );
}
