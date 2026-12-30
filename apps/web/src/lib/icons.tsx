import React from 'react';
import {
  BookOpen,
  Briefcase,
  Car,
  Coffee,
  Coins,
  Cookie,
  CreditCard,
  DollarSign,
  Dumbbell,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  MoreHorizontal,
  Music,
  PiggyBank,
  Plane,
  PlusCircle,
  Receipt,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export const ICON_MAP: Record<string, LucideIcon> = {
  Utensils,
  Car,
  Home,
  ShoppingBag,
  Gamepad2,
  HeartPulse,
  GraduationCap,
  MoreHorizontal,
  Briefcase,
  Gift,
  TrendingUp,
  PlusCircle,
  Wallet,
  Landmark,
  CreditCard,
  Smartphone,
  Coffee,
  Cookie,
  Zap,
  Plane,
  Music,
  Dumbbell,
  BookOpen,
  PiggyBank,
  DollarSign,
  Coins,
  Receipt,
  Tag,
};

export const CATEGORY_ICON_OPTIONS: ReadonlyArray<{ name: string; label: string }> = [
  { name: 'Utensils', label: 'Ăn uống' },
  { name: 'Coffee', label: 'Cà phê' },
  { name: 'Car', label: 'Di chuyển' },
  { name: 'Home', label: 'Nhà cửa' },
  { name: 'ShoppingBag', label: 'Mua sắm' },
  { name: 'Gamepad2', label: 'Giải trí' },
  { name: 'HeartPulse', label: 'Sức khỏe' },
  { name: 'GraduationCap', label: 'Giáo dục' },
  { name: 'Briefcase', label: 'Công việc' },
  { name: 'Gift', label: 'Quà tặng' },
  { name: 'TrendingUp', label: 'Đầu tư' },
  { name: 'PlusCircle', label: 'Thu khác' },
  { name: 'Zap', label: 'Hóa đơn' },
  { name: 'Plane', label: 'Du lịch' },
  { name: 'Dumbbell', label: 'Thể thao' },
  { name: 'Music', label: 'Âm nhạc' },
  { name: 'BookOpen', label: 'Sách' },
  { name: 'Receipt', label: 'Chi phí' },
  { name: 'MoreHorizontal', label: 'Khác' },
  { name: 'Tag', label: 'Nhãn' },
];

export const WALLET_ICON_OPTIONS: ReadonlyArray<{ name: string; label: string }> = [
  { name: 'Wallet', label: 'Ví tiền' },
  { name: 'Landmark', label: 'Ngân hàng' },
  { name: 'CreditCard', label: 'Thẻ' },
  { name: 'Smartphone', label: 'Ví điện tử' },
  { name: 'PiggyBank', label: 'Tiết kiệm' },
  { name: 'Coins', label: 'Tiền mặt' },
  { name: 'DollarSign', label: 'Tài chính' },
];

export const COLOR_OPTIONS: ReadonlyArray<string> = [
  '#f59e0b',
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#ef4444',
  '#ec4899',
  '#f97316',
  '#14b8a6',
  '#06b6d4',
  '#6366f1',
  '#84cc16',
  '#64748b',
];

export function getLucideIcon(name?: string | null): LucideIcon {
  if (!name) return Tag;
  return ICON_MAP[name] ?? Tag;
}

interface DynamicIconProps {
  name?: string | null;
  className?: string;
}

export function DynamicIcon({ name, className = 'h-5 w-5' }: DynamicIconProps) {
  const IconComponent = getLucideIcon(name);
  return <IconComponent className={className} aria-hidden="true" />;
}
