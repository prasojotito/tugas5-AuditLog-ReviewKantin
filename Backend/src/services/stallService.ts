import { getDb } from '../db/index.ts';
import {
  StallRepository,
  type CreateStallInput,
  type FindAllParams,
  type UpdateStallInput,
} from '../repositories/stallRepository.ts';
import { MenuItemRepository } from '../repositories/menuItemRepository.ts';
import { ApiRepository } from '../repositories/apiRepository.ts';
import { AuditRepository } from '../repositories/auditRepository.ts';
import type { MenuItemDto, StallResponseDto } from '../dtos/stallDto.ts';
import type { CreateReviewBody } from '../schemas/stall.schema.ts';
import type { AuthPayload } from '../utils/jwt.ts';
import type { RequestMeta } from '../utils/requestMeta.ts';
import { AppError } from '../errors/AppError.ts';

type StallRow = NonNullable<Awaited<ReturnType<StallRepository['findById']>>>;

const STALL_NOT_FOUND_MESSAGE = 'Data warung tidak ditemukan';

const pickStallSnapshot = (row: StallRow) => ({
  ownerId: row.ownerId,
  name: row.name,
  category: row.category,
  location: row.location,
  description: row.description,
});

export class StallService {
  private stallRepository: StallRepository;
  private menuItemRepository: MenuItemRepository;
  private apiRepository: ApiRepository;
  private auditRepository: AuditRepository;

  constructor(
    stallRepository: StallRepository = new StallRepository(),
    menuItemRepository: MenuItemRepository = new MenuItemRepository(),
    apiRepository: ApiRepository = new ApiRepository(),
    auditRepository: AuditRepository = new AuditRepository(),
  ) {
    this.stallRepository = stallRepository;
    this.menuItemRepository = menuItemRepository;
    this.apiRepository = apiRepository;
    this.auditRepository = auditRepository;
  }

  // Mapping row DB -> DTO API (sekaligus logika bisnis isPopular).
  private toDto(row: StallRow): StallResponseDto {
    const avgRating = Number(row.avgRating);
    return {
      id: row.id,
      ownerId: row.ownerId,
      name: row.name,
      category: row.category,
      location: row.location,
      description: row.description,
      avgRating,
      reviewCount: row.reviewCount,
      isPopular: avgRating >= 4.7,
    };
  }

  async getAllStalls(params: FindAllParams) {
    const { rows, total } = await this.stallRepository.findAll(params);
    return { data: rows.map((row) => this.toDto(row)), total };
  }

  async getStallById(id: number): Promise<StallResponseDto> {
    const row = await this.stallRepository.findById(id);
    if (!row) throw new AppError(404, STALL_NOT_FOUND_MESSAGE);
    return this.toDto(row);
  }

  async getStallMenus(id: number): Promise<MenuItemDto[]> {
    const row = await this.stallRepository.findById(id);
    if (!row) throw new AppError(404, STALL_NOT_FOUND_MESSAGE);
    return this.menuItemRepository.findByStallId(id);
  }

  async getStallReviews(id: number) {
    const row = await this.stallRepository.findById(id);
    if (!row) throw new AppError(404, STALL_NOT_FOUND_MESSAGE);
    return this.apiRepository.listReviewsByStallId(id);
  }

  async createStall(
    input: CreateStallInput,
    actor: AuthPayload,
    meta?: RequestMeta,
  ): Promise<StallResponseDto> {
    const db = await getDb();
    const row = await db.transaction(async (tx) => {
      const created = await this.stallRepository.create(input, tx);
      if (!created) throw new AppError(500, 'Gagal membuat data warung');

      await this.auditRepository.create(
        {
          userId: actor.id,
          action: 'CREATE_STALL',
          targetTable: 'STALLS',
          targetId: created.id,
          metadata: {
            role: actor.role,
            ip_address: meta?.ipAddress ?? null,
            user_agent: meta?.userAgent ?? null,
            after: pickStallSnapshot(created),
          },
        },
        tx,
      );

      return created;
    });
    return this.toDto(row);
  }

  async updateStall(
    id: number,
    input: UpdateStallInput,
    actor: AuthPayload,
    meta?: RequestMeta,
  ): Promise<StallResponseDto> {
    const db = await getDb();
    const row = await db.transaction(async (tx) => {
      const existing = await this.stallRepository.findById(id, tx);
      if (!existing) throw new AppError(404, STALL_NOT_FOUND_MESSAGE);

      // Owner hanya boleh mengubah warung miliknya; admin boleh semua.
      if (actor.role === 'owner' && existing.ownerId !== actor.id) {
        throw new AppError(403, 'Anda hanya boleh mengubah warung milik sendiri');
      }

      const updated = await this.stallRepository.update(id, input, tx);
      if (!updated) throw new AppError(404, STALL_NOT_FOUND_MESSAGE);

      await this.auditRepository.create(
        {
          userId: actor.id,
          action: 'UPDATE_STALL',
          targetTable: 'STALLS',
          targetId: updated.id,
          metadata: {
            role: actor.role,
            ip_address: meta?.ipAddress ?? null,
            user_agent: meta?.userAgent ?? null,
            before: pickStallSnapshot(existing),
            after: pickStallSnapshot(updated),
          },
        },
        tx,
      );

      return updated;
    });
    return this.toDto(row);
  }

  async deleteStall(
    id: number,
    actor: AuthPayload,
    meta?: RequestMeta,
  ): Promise<StallResponseDto> {
    const db = await getDb();
    const row = await db.transaction(async (tx) => {
      const deleted = await this.stallRepository.remove(id, tx);
      if (!deleted) throw new AppError(404, STALL_NOT_FOUND_MESSAGE);

      await this.auditRepository.create(
        {
          userId: actor.id,
          action: 'DELETE_STALL',
          targetTable: 'STALLS',
          targetId: deleted.id,
          metadata: {
            role: actor.role,
            ip_address: meta?.ipAddress ?? null,
            user_agent: meta?.userAgent ?? null,
            before: pickStallSnapshot(deleted),
          },
        },
        tx,
      );

      return deleted;
    });
    return this.toDto(row);
  }

  async createReview(
    stallId: number,
    actor: AuthPayload,
    input: CreateReviewBody,
    meta?: RequestMeta,
  ) {
    const db = await getDb();
    return db.transaction(async (tx) => {
      const stall = await this.stallRepository.findById(stallId, tx);
      if (!stall) throw new AppError(404, STALL_NOT_FOUND_MESSAGE);

      const review = await this.apiRepository.createReview(
        {
          stallId,
          userId: actor.id,
          rating: input.rating,
          comment: input.comment ?? null,
        },
        tx,
      );
      if (!review) throw new AppError(500, 'Gagal menambahkan review');

      await this.auditRepository.create(
        {
          userId: actor.id,
          action: 'CREATE_REVIEW',
          targetTable: 'REVIEWS',
          targetId: review.id,
          metadata: {
            role: actor.role,
            ip_address: meta?.ipAddress ?? null,
            user_agent: meta?.userAgent ?? null,
            after: {
              stallId: review.stallId,
              rating: review.rating,
              comment: review.comment,
            },
          },
        },
        tx,
      );

      return review;
    });
  }
}