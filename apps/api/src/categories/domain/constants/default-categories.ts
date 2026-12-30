import { CategoryType } from '@finance/shared-types';

export interface DefaultCategoryDefinition {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

export const DEFAULT_CATEGORIES: ReadonlyArray<DefaultCategoryDefinition> = [
  // EXPENSE (8)
  { name: 'Ăn uống', type: CategoryType.EXPENSE, icon: 'Utensils', color: '#f97316' },
  { name: 'Di chuyển', type: CategoryType.EXPENSE, icon: 'Car', color: '#3b82f6' },
  { name: 'Nhà cửa & Hóa đơn', type: CategoryType.EXPENSE, icon: 'Home', color: '#8b5cf6' },
  { name: 'Mua sắm', type: CategoryType.EXPENSE, icon: 'ShoppingBag', color: '#ec4899' },
  { name: 'Giải trí', type: CategoryType.EXPENSE, icon: 'Gamepad2', color: '#14b8a6' },
  { name: 'Sức khỏe', type: CategoryType.EXPENSE, icon: 'HeartPulse', color: '#ef4444' },
  { name: 'Giáo dục', type: CategoryType.EXPENSE, icon: 'GraduationCap', color: '#6366f1' },
  { name: 'Chi khác', type: CategoryType.EXPENSE, icon: 'MoreHorizontal', color: '#64748b' },
  // INCOME (4)
  { name: 'Lương', type: CategoryType.INCOME, icon: 'Briefcase', color: '#10b981' },
  { name: 'Thưởng', type: CategoryType.INCOME, icon: 'Gift', color: '#f59e0b' },
  { name: 'Đầu tư', type: CategoryType.INCOME, icon: 'TrendingUp', color: '#06b6d4' },
  { name: 'Thu khác', type: CategoryType.INCOME, icon: 'PlusCircle', color: '#84cc16' },
];
