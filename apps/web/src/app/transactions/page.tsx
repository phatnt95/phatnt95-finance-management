'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CategoryResponse,
  TransactionListResponse,
  TransactionResponse,
  TransactionType,
  WalletListResponse,
} from '@finance/shared-types';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { AppShell, useAppShell } from '@/components/AppShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { formatCurrency, formatDateTime, TRANSACTION_TYPE_LABELS } from '@/lib/format';
import { DynamicIcon } from '@/lib/icons';

function TransactionsContent() {
  const queryClient = useQueryClient();
  const { openCreateTransaction, openEditTransaction } = useAppShell();

  const [typeFilter, setTypeFilter] = useState<string>('');
  const [walletFilter, setWalletFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const limit = 20;

  const [deletingTx, setDeletingTx] = useState<TransactionResponse | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data: walletList } = useQuery({
    queryKey: ['wallets', { includeArchived: true }],
    queryFn: () => apiFetch<WalletListResponse>('/wallets?includeArchived=true'),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories', { includeArchived: true }],
    queryFn: () => apiFetch<CategoryResponse[]>('/categories?includeArchived=true'),
  });

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (typeFilter) params.set('type', typeFilter);
    if (walletFilter) params.set('walletId', walletFilter);
    if (categoryFilter) params.set('categoryId', categoryFilter);
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    if (search.trim()) params.set('search', search.trim());
    return params.toString();
  }, [page, limit, typeFilter, walletFilter, categoryFilter, fromDate, toDate, search]);

  const {
    data: txList,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['transactions', queryString],
    queryFn: () => apiFetch<TransactionListResponse>(`/transactions?${queryString}`),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<TransactionResponse>(`/transactions/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      setDeletingTx(null);
      setDeleteError(null);
    },
    onError: (err) => {
      setDeleteError(getErrorMessage(err, 'Không thể xóa giao dịch.'));
    },
  });

  const hasFilters = Boolean(
    typeFilter || walletFilter || categoryFilter || fromDate || toDate || search.trim(),
  );

  const resetFilters = () => {
    setTypeFilter('');
    setWalletFilter('');
    setCategoryFilter('');
    setFromDate('');
    setToDate('');
    setSearch('');
    setPage(1);
  };

  const items = txList?.items ?? [];
  const pagination = txList?.pagination ?? { page: 1, limit, total: 0, totalPages: 1 };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Lịch sử giao dịch
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Theo dõi, lọc và quản lý toàn bộ thu chi, chuyển khoản.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <Link
            href="/statements/import"
            className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-primary bg-transparent px-4 py-2.5 text-sm font-semibold text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <FileUp className="h-4 w-4" aria-hidden="true" />
            Nhập sao kê PDF
          </Link>

          <button
            type="button"
            onClick={() => openCreateTransaction()}
            className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Ghi giao dịch
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm theo ghi chú..."
              aria-label="Tìm theo ghi chú"
              className="block w-full rounded-xl border border-border bg-background pl-10 pr-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
            />
          </div>

          {/* Type */}
          <select
            aria-label="Lọc theo loại giao dịch"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
          >
            <option value="">Tất cả loại</option>
            <option value={TransactionType.EXPENSE}>
              {TRANSACTION_TYPE_LABELS[TransactionType.EXPENSE]}
            </option>
            <option value={TransactionType.INCOME}>
              {TRANSACTION_TYPE_LABELS[TransactionType.INCOME]}
            </option>
            <option value={TransactionType.TRANSFER}>
              {TRANSACTION_TYPE_LABELS[TransactionType.TRANSFER]}
            </option>
          </select>

          {/* Wallet */}
          <select
            aria-label="Lọc theo ví"
            value={walletFilter}
            onChange={(e) => {
              setWalletFilter(e.target.value);
              setPage(1);
            }}
            className="cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
          >
            <option value="">Tất cả ví</option>
            {(walletList?.wallets ?? []).map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>

          {/* Category */}
          <select
            aria-label="Lọc theo danh mục"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
          >
            <option value="">Tất cả danh mục</option>
            {(categories ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="from-date" className="text-xs font-medium text-muted-foreground">
                Từ ngày
              </label>
              <input
                id="from-date"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="to-date" className="text-xs font-medium text-muted-foreground">
                Đến ngày
              </label>
              <input
                id="to-date"
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
            </div>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground hover:bg-border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {deleteError && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          {deleteError}
        </div>
      )}

      {isError && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          {getErrorMessage(error, 'Không thể tải danh sách giao dịch.')}
        </div>
      )}

      {/* List */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <p className="text-base font-semibold text-foreground">
              Không tìm thấy giao dịch nào
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasFilters
                ? 'Thử thay đổi hoặc xóa bộ lọc để xem thêm giao dịch.'
                : 'Hãy ghi giao dịch đầu tiên của bạn ngay bây giờ.'}
            </p>
            {!hasFilters && (
              <button
                type="button"
                onClick={() => openCreateTransaction()}
                className="mt-4 cursor-pointer inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Ghi giao dịch
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {items.map((tx) => {
              const isTransfer = tx.type === TransactionType.TRANSFER;
              const isIncome = tx.type === TransactionType.INCOME;
              const color = isTransfer
                ? '#0EA5E9'
                : tx.categoryColor || (isIncome ? '#10B981' : '#EF4444');

              return (
                <div
                  key={tx.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-muted/50 transition-colors duration-200"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${color}22`, color }}
                    >
                      {isTransfer ? (
                        <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <DynamicIcon name={tx.categoryIcon} className="h-5 w-5" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {isTransfer ? 'Chuyển khoản' : tx.categoryName || 'Danh mục'}
                        </p>
                        <span className="rounded-md bg-background border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {isTransfer
                            ? `${tx.walletName} → ${tx.toWalletName ?? ''}`
                            : tx.walletName}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDateTime(tx.occurredAt)}
                        {tx.note ? ` · ${tx.note}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pl-13 sm:pl-0">
                    <span
                      className={`text-base font-bold tabular-nums ${
                        isTransfer
                          ? 'text-transfer'
                          : isIncome
                            ? 'text-income'
                            : 'text-destructive'
                      }`}
                    >
                      {isIncome ? '+' : isTransfer ? '' : '-'}
                      {formatCurrency(tx.amount)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditTransaction(tx)}
                        aria-label={`Sửa giao dịch ${tx.categoryName || 'Chuyển khoản'}`}
                        className="cursor-pointer rounded-lg border border-border bg-background p-2 text-muted-foreground hover:border-primary hover:text-amber-600 dark:hover:text-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeletingTx(tx);
                        }}
                        aria-label={`Xóa giao dịch ${tx.categoryName || 'Chuyển khoản'}`}
                        className="cursor-pointer rounded-lg border border-border bg-background p-2 text-muted-foreground hover:border-destructive hover:text-destructive transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border bg-surface px-4 py-3">
            <span className="text-xs text-muted-foreground">
              Trang <strong className="text-foreground">{pagination.page}</strong> /{' '}
              {pagination.totalPages} ({pagination.total} giao dịch)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Trước
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Sau
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deletingTx)}
        title="Xóa giao dịch"
        description={`Bạn có chắc chắn muốn xóa giao dịch ${
          deletingTx ? formatCurrency(deletingTx.amount) : ''
        }? Số dư ví liên quan sẽ được hoàn tác tự động.`}
        confirmLabel="Xóa giao dịch"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={() => deletingTx && deleteMutation.mutate(deletingTx.id)}
        onCancel={() => setDeletingTx(null)}
      />
    </div>
  );
}

export default function TransactionsPage() {
  return (
    <AppShell>
      <TransactionsContent />
    </AppShell>
  );
}
