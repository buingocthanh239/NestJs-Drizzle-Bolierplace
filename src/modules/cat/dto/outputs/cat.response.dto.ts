import { ApiProperty } from '@nestjs/swagger';
import { CatModel } from '../../repositories/cat.repository';

export class CatResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: 'Fluffy' })
  name: string;

  @ApiProperty({ example: 3 })
  age: number;

  @ApiProperty({ example: 'Persian' })
  breed: string;

  constructor(cat: CatModel) {
    this.id = cat.id;
    this.name = cat.name;
    this.age = cat.age;
    this.breed = cat.breed;
  }

  static fromEntity(cat: CatModel): CatResponseDto {
    return new CatResponseDto(cat);
  }

  static fromEntities(cats: CatModel[]): CatResponseDto[] {
    return cats.map((cat) => new CatResponseDto(cat));
  }
}
