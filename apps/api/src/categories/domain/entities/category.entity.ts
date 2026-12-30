import { CategoryResponse, CategoryType } from '@finance/shared-types';

export class Category {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly type: CategoryType,
    public readonly icon: string | null,
    public readonly color: string | null,
    public readonly isDefault: boolean,
    public readonly archived: boolean,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  toResponse(): CategoryResponse {
    return {
      id: this.id,
      userId: this.userId,
      name: this.name,
      type: this.type,
      icon: this.icon,
      color: this.color,
      isDefault: this.isDefault,
      archived: this.archived,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
