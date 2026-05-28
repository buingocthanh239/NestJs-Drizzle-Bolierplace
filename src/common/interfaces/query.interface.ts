import { EOrderBy } from '../enums/app.enum';

export interface IQuery {
  page?: number;
  limit?: number;
  sort?: EOrderBy;
  search?: any;
  field?: string;
}
