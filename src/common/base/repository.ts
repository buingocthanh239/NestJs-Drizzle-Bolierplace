import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { count, eq, SQL } from 'drizzle-orm';
import { PaginationDataResponse } from './response';
import { DEFAULT_TAKE, MAX_TAKE } from '../constants/app.constant';
import { DbTransactionAdapter } from 'src/core/decorators/transaction.decorator';

@Injectable()
export abstract class DrizzleRepositoryBase<TSelect> {
  constructor(
    protected readonly txHost: TransactionHost<DbTransactionAdapter>,
    protected readonly table: any,
  ) {}

  async findById(id: string): Promise<TSelect | null> {
    const results = await this.txHost.tx
      .select()
      .from(this.table)
      .where(eq(this.table.id, id))
      .limit(1);
    return (results[0] as TSelect) ?? null;
  }

  async findOne(where: SQL): Promise<TSelect | null> {
    const results = await this.txHost.tx
      .select()
      .from(this.table)
      .where(where)
      .limit(1);
    return (results[0] as TSelect) ?? null;
  }

  async findMany(where?: SQL): Promise<TSelect[]> {
    const results = await this.txHost.tx.select().from(this.table).where(where);
    return results as TSelect[];
  }

  async paginate(
    pagination: { page?: number; perPage?: number },
    where?: SQL,
  ): Promise<PaginationDataResponse<TSelect>> {
    const page = pagination.page ?? 1;
    const perPage = Math.min(pagination.perPage ?? DEFAULT_TAKE, MAX_TAKE);
    const offset = (page - 1) * perPage;

    const [items, [{ total }]] = await Promise.all([
      this.txHost.tx
        .select()
        .from(this.table)
        .where(where)
        .limit(perPage)
        .offset(offset),
      this.txHost.tx.select({ total: count() }).from(this.table).where(where),
    ]);

    return {
      items: items as TSelect[],
      total_items: Number(total),
      item_count: items.length,
      items_per_page: perPage,
      total_pages: Math.ceil(Number(total) / perPage),
      current_page: page,
    };
  }

  async create(data: any): Promise<TSelect> {
    const results = await this.txHost.tx
      .insert(this.table)
      .values(data)
      .returning();
    return results[0] as TSelect;
  }

  async update(id: string, data: any): Promise<TSelect> {
    const results = await this.txHost.tx
      .update(this.table)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(this.table.id, id))
      .returning();
    return results[0] as TSelect;
  }

  async deleteById(id: string): Promise<void> {
    await this.txHost.tx.delete(this.table).where(eq(this.table.id, id));
  }

  async count(where?: SQL): Promise<number> {
    const [{ total }] = await this.txHost.tx
      .select({ total: count() })
      .from(this.table)
      .where(where);
    return Number(total);
  }

  async exists(where: SQL): Promise<boolean> {
    const total = await this.count(where);
    return total > 0;
  }
}
