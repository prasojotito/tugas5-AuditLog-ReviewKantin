import { getDb } from '../db/index.ts';
import { ApiRepository } from '../repositories/apiRepository.ts';
import { AuditRepository } from '../repositories/auditRepository.ts';
import type { AuthPayload } from '../utils/jwt.ts';
import type { RequestMeta } from '../utils/requestMeta.ts';

type MenuRow = NonNullable<Awaited<ReturnType<ApiRepository['getMenuItem']>>>;

const pickMenuSnapshot = (row: MenuRow) => ({
  stallId: row.stallId,
  name: row.name,
  price: row.price,
  isAvailable: row.isAvailable,
});

export class ApiService {
  constructor(
    private readonly repository: ApiRepository = new ApiRepository(),
    private readonly auditRepository: AuditRepository = new AuditRepository(),
  ) {}

  listUsers() { return this.repository.listUsers(); }
  listMenuItems() { return this.repository.listMenuItems(); }
  getMenuItem(id: number) { return this.repository.getMenuItem(id); }
  listReviews() { return this.repository.listReviews(); }
  listFlags() { return this.repository.listFlags(); }
  listAuditLogs() { return this.repository.listAuditLogs(); }

  async createUser(input: { name: string; email: string; passwordHash: string; role: 'admin' | 'owner' | 'customer' }) {
    if (!input.name || !input.email || !input.passwordHash || !['admin', 'owner', 'customer'].includes(input.role)) {
      throw new Error('INVALID_USER_INPUT');
    }
    return this.repository.createUser(input);
  }

  async createMenuItem(
    input: { stallId: number; name: string; price: number; isAvailable?: boolean },
    actor: AuthPayload,
    meta?: RequestMeta,
  ) {
    if (!Number.isInteger(input.stallId) || !input.name || !Number.isFinite(input.price) || input.price < 0) {
      throw new Error('INVALID_MENU_INPUT');
    }
    const db = await getDb();
    return db.transaction(async (tx) => {
      const created = await this.repository.createMenuItem(
        { ...input, isAvailable: input.isAvailable ?? true },
        tx,
      );
      if (!created) return undefined;

      await this.auditRepository.create(
        {
          userId: actor.id,
          action: 'CREATE_MENU',
          targetTable: 'MENU_ITEMS',
          targetId: created.id,
          metadata: {
            role: actor.role,
            ip_address: meta?.ipAddress ?? null,
            user_agent: meta?.userAgent ?? null,
            after: pickMenuSnapshot(created),
          },
        },
        tx,
      );

      return created;
    });
  }

  async updateMenuItem(
    id: number,
    input: Partial<{ stallId: number; name: string; price: number; isAvailable: boolean }>,
    actor: AuthPayload,
    meta?: RequestMeta,
  ) {
    if (input.stallId !== undefined && !Number.isInteger(input.stallId)) throw new Error('INVALID_MENU_INPUT');
    if (input.name !== undefined && !input.name) throw new Error('INVALID_MENU_INPUT');
    if (input.price !== undefined && (!Number.isFinite(input.price) || input.price < 0)) throw new Error('INVALID_MENU_INPUT');

    const db = await getDb();
    return db.transaction(async (tx) => {
      const before = await this.repository.getMenuItem(id, tx);
      if (!before) return undefined;

      const updated = await this.repository.updateMenuItem(id, input, tx);
      if (!updated) return undefined;

      await this.auditRepository.create(
        {
          userId: actor.id,
          action: 'UPDATE_MENU',
          targetTable: 'MENU_ITEMS',
          targetId: updated.id,
          metadata: {
            role: actor.role,
            ip_address: meta?.ipAddress ?? null,
            user_agent: meta?.userAgent ?? null,
            before: pickMenuSnapshot(before),
            after: pickMenuSnapshot(updated),
          },
        },
        tx,
      );

      return updated;
    });
  }

  async deleteMenuItem(id: number, actor: AuthPayload, meta?: RequestMeta) {
    const db = await getDb();
    return db.transaction(async (tx) => {
      const deleted = await this.repository.deleteMenuItem(id, tx);
      if (!deleted) return undefined;

      await this.auditRepository.create(
        {
          userId: actor.id,
          action: 'DELETE_MENU',
          targetTable: 'MENU_ITEMS',
          targetId: deleted.id,
          metadata: {
            role: actor.role,
            ip_address: meta?.ipAddress ?? null,
            user_agent: meta?.userAgent ?? null,
            before: pickMenuSnapshot(deleted),
          },
        },
        tx,
      );

      return deleted;
    });
  }

  async createReview(
    input: { stallId: number; userId: number; rating: number; comment?: string | null },
    actor?: AuthPayload,
    meta?: RequestMeta,
  ) {
    if (!Number.isInteger(input.stallId) || !Number.isInteger(input.userId) ||
      !Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
      throw new Error('INVALID_REVIEW_INPUT');
    }
    const db = await getDb();
    return db.transaction(async (tx) => {
      const created = await this.repository.createReview(input, tx);
      if (!created) return undefined;

      await this.auditRepository.create(
        {
          userId: actor?.id ?? input.userId,
          action: 'CREATE_REVIEW',
          targetTable: 'REVIEWS',
          targetId: created.id,
          metadata: {
            role: actor?.role ?? null,
            ip_address: meta?.ipAddress ?? null,
            user_agent: meta?.userAgent ?? null,
            after: {
              stallId: created.stallId,
              rating: created.rating,
              comment: created.comment,
            },
          },
        },
        tx,
      );

      return created;
    });
  }

  async deleteReview(id: number, actor: AuthPayload, meta?: RequestMeta) {
    const db = await getDb();
    return db.transaction(async (tx) => {
      const deleted = await this.repository.deleteReview(id, tx);
      if (!deleted) return undefined;

      await this.auditRepository.create(
        {
          userId: actor.id,
          action: 'DELETE_REVIEW',
          targetTable: 'REVIEWS',
          targetId: deleted.id,
          metadata: {
            role: actor.role,
            ip_address: meta?.ipAddress ?? null,
            user_agent: meta?.userAgent ?? null,
            before: {
              stallId: deleted.stallId,
              userId: deleted.userId,
              rating: deleted.rating,
              comment: deleted.comment,
            },
          },
        },
        tx,
      );

      return deleted;
    });
  }
  createLike(input: { reviewId: number; userId: number }) {
    if (!Number.isInteger(input.reviewId) || !Number.isInteger(input.userId)) throw new Error('INVALID_LIKE_INPUT');
    return this.repository.createLike(input);
  }
  deleteLike(id: number) { return this.repository.deleteLike(id); }

  async updateFlagStatus(id: number, status: 'pending' | 'dismissed' | 'resolved') {
    if (!['pending', 'dismissed', 'resolved'].includes(status)) throw new Error('INVALID_FLAG_STATUS');
    return this.repository.updateFlagStatus(id, status);
  }

  createAuditLog(input: {
    userId: number;
    action: string;
    targetTable: string;
    targetId: number;
    metadata?: string | null;
  }) {
    if (!Number.isInteger(input.userId) || !input.action || !input.targetTable || !Number.isInteger(input.targetId)) {
      throw new Error('INVALID_AUDIT_INPUT');
    }
    return this.repository.createAuditLog(input);
  }
}