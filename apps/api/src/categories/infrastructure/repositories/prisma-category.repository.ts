import { Injectable } from '@nestjs/common';
import { Category as PrismaCategory } from '@prisma/client';
import { CategoryType } from '@finance/shared-types';
import { PrismaService } from '../../../prisma/prisma.service';
import { Category } from '../../domain/entities/category.entity';
import {
  CreateCategoryData,
  ICategoryRepository,
  UpdateCategoryData,
} from '../../domain/repositories/category.repository.interface';

@Injectable()
export class PrismaCategoryRepository implements ICategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  private mapToEntity(dbCategory: PrismaCategory): Category {
    return new Category(
      dbCategory.id,
      dbCategory.userId,
      dbCategory.name,
      dbCategory.type as CategoryType,
      dbCategory.icon,
      dbCategory.color,
      dbCategory.isDefault,
      dbCategory.archived,
      dbCategory.createdAt,
      dbCategory.updatedAt,
    );
  }

  async create(data: CreateCategoryData): Promise<Category> {
    const created = await this.prisma.category.create({
      data: {
        userId: data.userId,
        name: data.name,
        type: data.type,
        icon: data.icon ?? null,
        color: data.color ?? null,
        isDefault: data.isDefault ?? false,
      },
    });
    return this.mapToEntity(created);
  }

  async createMany(data: CreateCategoryData[]): Promise<number> {
    const result = await this.prisma.category.createMany({
      data: data.map((item) => ({
        userId: item.userId,
        name: item.name,
        type: item.type,
        icon: item.icon ?? null,
        color: item.color ?? null,
        isDefault: item.isDefault ?? false,
      })),
      skipDuplicates: true,
    });
    return result.count;
  }

  async findAllByUserId(
    userId: string,
    filters: { type?: CategoryType; includeArchived: boolean },
  ): Promise<Category[]> {
    const categories = await this.prisma.category.findMany({
      where: {
        userId,
        ...(filters.type !== undefined ? { type: filters.type } : {}),
        ...(filters.includeArchived ? {} : { archived: false }),
      },
      orderBy: [{ type: 'asc' }, { isDefault: 'desc' }, { createdAt: 'asc' }],
    });
    return categories.map((c) => this.mapToEntity(c));
  }

  async findById(id: string): Promise<Category | null> {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });
    return category ? this.mapToEntity(category) : null;
  }

  async findByUserIdNameAndType(
    userId: string,
    name: string,
    type: CategoryType,
  ): Promise<Category | null> {
    const category = await this.prisma.category.findFirst({
      where: {
        userId,
        name: { equals: name, mode: 'insensitive' },
        type,
      },
    });
    return category ? this.mapToEntity(category) : null;
  }

  async update(id: string, data: UpdateCategoryData): Promise<Category> {
    const updated = await this.prisma.category.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.icon !== undefined ? { icon: data.icon } : {}),
        ...(data.color !== undefined ? { color: data.color } : {}),
        ...(data.archived !== undefined ? { archived: data.archived } : {}),
      },
    });
    return this.mapToEntity(updated);
  }

  async archive(id: string): Promise<Category> {
    const archived = await this.prisma.category.update({
      where: { id },
      data: { archived: true },
    });
    return this.mapToEntity(archived);
  }
}
