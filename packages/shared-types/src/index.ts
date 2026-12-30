/* eslint-disable @typescript-eslint/no-explicit-any */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    statusCode: number;
    message: string;
    code?: string;
    details?: any;
  };
  meta?: {
    timestamp: string;
    path: string;
  };
}

export interface UserResponse {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: UserResponse;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}

export enum WalletType {
  CASH = 'CASH',
  BANK = 'BANK',
  E_WALLET = 'E_WALLET',
  CREDIT_CARD = 'CREDIT_CARD',
}

export enum CategoryType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
}

export interface WalletResponse {
  id: string;
  userId: string;
  name: string;
  type: WalletType;
  initialBalance: number;
  balance: number;
  icon: string | null;
  color: string | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WalletListResponse {
  wallets: WalletResponse[];
  totalBalance: number;
}

export interface CategoryResponse {
  id: string;
  userId: string;
  name: string;
  type: CategoryType;
  icon: string | null;
  color: string | null;
  isDefault: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
  TRANSFER = 'TRANSFER',
}

export interface TransactionResponse {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  walletId: string;
  walletName: string;
  toWalletId: string | null;
  toWalletName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  note: string | null;
  occurredAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionListResponse {
  items: TransactionResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CategoryBreakdownItem {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  categoryColor: string | null;
  amount: number;
  percentage: number;
}

export interface DashboardSummaryResponse {
  month: string;
  timeZone: string;
  totalBalance: number;
  totalIncome: number;
  totalExpense: number;
  netIncome: number;
  expenseByCategory: CategoryBreakdownItem[];
  incomeByCategory: CategoryBreakdownItem[];
  recentTransactions: TransactionResponse[];
}

export interface ParsedStatementItem {
  id: string;
  type: CategoryType;
  amount: number;
  occurredAt: string;
  note: string;
  suggestedCategoryId: string | null;
  isPossibleDuplicate: boolean;
}

export interface ParseStatementResponse {
  walletId: string;
  items: ParsedStatementItem[];
  rawMarkdownPreview: string;
}

export interface ImportStatementItemDto {
  type: CategoryType;
  amount: number;
  categoryId: string;
  occurredAt: string;
  note?: string | null;
}

export interface ImportStatementResponse {
  importedCount: number;
  walletId: string;
  newBalance: number;
}
