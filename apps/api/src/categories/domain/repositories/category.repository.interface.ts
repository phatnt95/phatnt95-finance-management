import { CategoryType } from '@finance/shared-types';
import { Category } from '../entities/category.entity';

export interface CreateCategoryData {
  userId: string;
  name: string;
  type: CategoryType;
  icon?: string | null;
  color?: string | null;
  isDefault?: boolean;
}

export interface UpdateCategoryData {
  name?: string;
  icon?: string | null;
  color?: string | null;
  archived?: boolean;
}

export interface ICategoryRepository {
  create(data: CreateCategoryData): Promise<Category>;
  createMany(data: CreateCategoryData[]): Promise<number>;
  findAllByUserId(
    userId: string,
    filters: { type?: CategoryType; includeArchived: boolean },
  ): Promise<Category[]>;
  findById(id: string): Promise<Category | null>;
  findByUserIdNameAndType(
    userId: string,
    name: string,
    type: CategoryType,
  ): Promise<Category | null>;
  update(id: string, data: UpdateCategoryData): Promise<Category>;
  archive(id: string): Promise<Category>;
}

export const ICategoryRepository = Symbol('ICategoryRepository');
