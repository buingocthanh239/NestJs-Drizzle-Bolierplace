import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiNoContentResponse,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import { CatService } from '../services/cat.service';
import { CreateCatDto } from '../dto/inputs/create-cat.dto';
import { FindAllCatsDto } from '../dto/inputs/find-all-cats.dto';
import { UpdateCatDto } from '../dto/inputs/update-cat.dto';
import { CatResponseDto } from '../dto/outputs/cat.response.dto';
import { CustomApiSuccessResponse } from 'src/core/docs/decorators/custom-api-success-response.decorator';
import { CustomApiPaginationResponse } from 'src/core/docs/decorators/custom-api-pagination-response.decorator';

@ApiTags('cats')
@Controller('v1/cats')
export class CatController {
  constructor(private readonly catService: CatService) {}

  @CustomApiSuccessResponse({
    description: 'Cat created successfully',
    summary: 'Create a cat',
    dataModel: CatResponseDto,
    status: HttpStatus.CREATED,
  })
  @Post()
  create(@Body() createCatDto: CreateCatDto) {
    return this.catService.create(createCatDto);
  }

  @CustomApiPaginationResponse({
    description: 'List of cats',
    summary: 'Get all cats',
    dataModel: CatResponseDto,
    status: HttpStatus.OK,
  })
  @Get()
  findAll(@Query() query: FindAllCatsDto) {
    return this.catService.findAll(query);
  }

  @Get(':id')
  @CustomApiSuccessResponse({
    description: 'Cat found',
    summary: 'Get a cat by id',
    dataModel: CatResponseDto,
    status: HttpStatus.OK,
  })
  @ApiNotFoundResponse({ description: 'Cat not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.catService.findOne(id);
  }

  @Patch(':id')
  @CustomApiSuccessResponse({
    description: 'Cat updated successfully',
    summary: 'Update a cat',
    dataModel: CatResponseDto,
    status: HttpStatus.OK,
  })
  @ApiNotFoundResponse({ description: 'Cat not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCatDto: UpdateCatDto,
  ) {
    return this.catService.update(id, updateCatDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a cat' })
  @ApiNoContentResponse({ description: 'Cat deleted successfully' })
  @ApiNotFoundResponse({ description: 'Cat not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.catService.remove(id);
  }
}
