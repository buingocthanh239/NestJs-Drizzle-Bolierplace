import { ApiPropertyOptional } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { FindAllQueryBase } from 'src/common/base/query';
import { EOrderBy } from 'src/common/enums/app.enum';

export enum CatSortField {
  NAME = 'name',
  AGE = 'age',
  BREED = 'breed',
  CREATED_AT = 'created_at',
}

export class FindAllCatsDto extends FindAllQueryBase {
  @ApiPropertyOptional({
    example: 'Whiskers',
    description: 'Search by name or breed',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: CatSortField,
    default: CatSortField.CREATED_AT,
    name: 'sort_by',
  })
  @IsOptional()
  @IsEnum(CatSortField)
  @Expose({ name: 'sort_by' })
  sortBy?: CatSortField = CatSortField.CREATED_AT;

  @ApiPropertyOptional({
    enum: EOrderBy,
    default: EOrderBy.DESC,
    name: 'sort_order',
  })
  @IsOptional()
  @IsEnum(EOrderBy)
  @Expose({ name: 'sort_order' })
  sortOrder?: EOrderBy = EOrderBy.DESC;
}
