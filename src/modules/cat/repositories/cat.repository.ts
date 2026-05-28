import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { asc, count, desc, ilike, or, SQL } from 'drizzle-orm';
import { DrizzleRepositoryBase } from 'src/common/base/repository';
import { DbTransactionAdapter } from 'src/core/decorators/transaction.decorator';
import { cats } from 'src/database/schema/cat.schema';
import { PaginationDataResponse } from 'src/common/base/response';
import { DEFAULT_TAKE, MAX_TAKE } from 'src/common/constants/app.constant';
import { FindAllCatsDto } from '../dto/inputs/find-all-cats.dto';

export type CatModel = typeof cats.$inferSelect;

@Injectable()
export class CatRepository extends DrizzleRepositoryBase<CatModel> {
  constructor(txHost: TransactionHost<DbTransactionAdapter>) {
    super(txHost, cats);
  }

  async findAllPaginated(
    query: FindAllCatsDto,
  ): Promise<PaginationDataResponse<CatModel>> {
    const { page, perPage, search, sortBy, sortOrder = 'DESC' } = query;

    const where: SQL | undefined = search
      ? or(ilike(cats.name, `%${search}%`), ilike(cats.breed, `%${search}%`))
      : undefined;

    const p = page ?? 1;
    const pp = Math.min(perPage ?? DEFAULT_TAKE, MAX_TAKE);
    const offset = (p - 1) * pp;

    const orderColumn =
      sortBy === 'name'
        ? cats.name
        : sortBy === 'age'
        ? cats.age
        : sortBy === 'breed'
        ? cats.breed
        : cats.createdAt;
    const orderFn = sortOrder === 'ASC' ? asc : desc;

    const [items, [{ total }]] = await Promise.all([
      this.txHost.tx
        .select()
        .from(cats)
        .where(where)
        .orderBy(orderFn(orderColumn))
        .limit(pp)
        .offset(offset),
      this.txHost.tx.select({ total: count() }).from(cats).where(where),
    ]);

    return {
      items,
      total_items: Number(total),
      item_count: items.length,
      items_per_page: pp,
      total_pages: Math.ceil(Number(total) / pp),
      current_page: p,
    };
  }
}
