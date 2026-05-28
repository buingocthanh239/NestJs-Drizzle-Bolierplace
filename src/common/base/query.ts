import { ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export class FindAllQueryBase {
  @ApiPropertyOptional({ example: 1, default: 1, name: 'page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Expose({ name: 'page' })
  page?: number = 1;

  @ApiPropertyOptional({ example: 10, default: 10, name: 'per_page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Expose({ name: 'per_page' })
  perPage?: number = 10;
}
