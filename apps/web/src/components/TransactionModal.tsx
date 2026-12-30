'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CategoryResponse,
  CategoryType,
  TransactionResponse,
  TransactionType,
  WalletListResponse,
} from '@finance/shared-types';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Loader2, X } from 'lucide-react';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { formatCurrency, localDateInputToIso, toLocalDateInputValue } from '@/lib/format';
import { DynamicIcon } from '@/lib/icons';

const transactionSchema = z
  .object({
    type: z.nativeEnum(TransactionType),
    amount: z
      .string()
      .min(1, 'Vui lòng nhập số tiền')
      .refine((val) => {
        const num = Number(val);
        return Number.isInteger(num) && num > 0;
      }, 'Số tiền phải là số nguyên lớn hơn 0'),
    walletId: z.string().min(1, 'Vui lòng chọn ví'),
    toWalletId: z.string().optional(),
    categoryId: z.string().optional(),
    occurredAt: z
      .string()
      .min(1, 'Vui lòng chọn ngày')
      .refine((val) => localDateInputToIso(val) !== null, 'Ngày không hợp lệ'),
    note: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === TransactionType.TRANSFER) {
      if (!data.toWalletId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Vui lòng chọn ví đích',
          path: ['toWalletId'],
        });
      } else if (data.toWalletId === data.walletId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Ví đích phải khác ví nguồn',
          path: ['toWalletId'],
        });
      }
    } else if (!data.categoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Vui lòng chọn danh mục',
        path: ['categoryId'],
      });
    }
  });

type TransactionFormValues = z.infer<typeof transactionSchema>;

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTransaction?: TransactionResponse | null;
  defaultWalletId?: string;
}

export function TransactionModal({
  isOpen,
  onClose,
  initialTransaction,
  defaultWalletId,
}: TransactionModalProps) {
  const queryClient = useQueryClient();
  const [apiError, setApiError] = useState<string | null>(null);
  const isEditing = Boolean(initialTransaction);

  const { data: walletList } = useQuery({
    queryKey: ['wallets', { includeArchived: false }],
    queryFn: () => apiFetch<WalletListResponse>('/wallets?includeArchived=false'),
    enabled: isOpen,
  });

  const { data: categories } = useQuery({
    queryKey: ['categories', { includeArchived: false }],
    queryFn: () => apiFetch<CategoryResponse[]>('/categories?includeArchived=false'),
    enabled: isOpen,
  });

  const activeWallets = useMemo(() => walletList?.wallets ?? [], [walletList]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: TransactionType.EXPENSE,
      amount: '',
      walletId: '',
      toWalletId: '',
      categoryId: '',
      occurredAt: toLocalDateInputValue(),
      note: '',
    },
  });

  const selectedType = watch('type');
  const selectedWalletId = watch('walletId');
  const selectedCategoryId = watch('categoryId');

  const filteredCategories = useMemo(() => {
    if (!categories || selectedType === TransactionType.TRANSFER) return [];
    const targetCategoryType =
      selectedType === TransactionType.INCOME ? CategoryType.INCOME : CategoryType.EXPENSE;
    return categories.filter((c) => c.type === targetCategoryType);
  }, [categories, selectedType]);

  useEffect(() => {
    if (!isOpen) return;
    setApiError(null);

    if (initialTransaction) {
      reset({
        type: initialTransaction.type,
        amount: String(initialTransaction.amount),
        walletId: initialTransaction.walletId,
        toWalletId: initialTransaction.toWalletId ?? '',
        categoryId: initialTransaction.categoryId ?? '',
        occurredAt: toLocalDateInputValue(initialTransaction.occurredAt),
        note: initialTransaction.note ?? '',
      });
    } else {
      reset({
        type: TransactionType.EXPENSE,
        amount: '',
        walletId: defaultWalletId || activeWallets[0]?.id || '',
        toWalletId: '',
        categoryId: '',
        occurredAt: toLocalDateInputValue(),
        note: '',
      });
    }
  }, [isOpen, initialTransaction, defaultWalletId, activeWallets, reset]);

  // Auto-select first wallet if none selected yet
  useEffect(() => {
    if (isOpen && !selectedWalletId && activeWallets.length > 0) {
      setValue('walletId', activeWallets[0].id);
    }
  }, [isOpen, selectedWalletId, activeWallets, setValue]);

  // Ensure selectedCategoryId belongs to the active type tab
  useEffect(() => {
    if (!isOpen || selectedType === TransactionType.TRANSFER) return;
    if (filteredCategories.length === 0) return;
    const exists = filteredCategories.some((c) => c.id === selectedCategoryId);
    if (!exists) {
      setValue('categoryId', filteredCategories[0].id);
    }
  }, [isOpen, selectedType, filteredCategories, selectedCategoryId, setValue]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const mutation = useMutation({
    mutationFn: async (values: TransactionFormValues) => {
      const parsedAmount = Number(values.amount);
      const isoDate = localDateInputToIso(values.occurredAt);
      if (!isoDate) {
        throw new Error('Ngày không hợp lệ');
      }
      const trimmedNote = values.note?.trim() ?? '';

      if (isEditing && initialTransaction) {
        const body = {
          type: values.type,
          amount: parsedAmount,
          walletId: values.walletId,
          toWalletId: values.type === TransactionType.TRANSFER ? values.toWalletId || null : null,
          categoryId: values.type === TransactionType.TRANSFER ? null : values.categoryId || null,
          note: trimmedNote || null,
          occurredAt: isoDate,
        };
        return apiFetch<TransactionResponse>(`/transactions/${initialTransaction.id}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
      }

      const body: Record<string, unknown> = {
        type: values.type,
        amount: parsedAmount,
        walletId: values.walletId,
        occurredAt: isoDate,
      };
      if (values.type === TransactionType.TRANSFER) {
        body.toWalletId = values.toWalletId;
      } else {
        body.categoryId = values.categoryId;
      }
      if (trimmedNote) {
        body.note = trimmedNote;
      }

      return apiFetch<TransactionResponse>('/transactions', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      onClose();
    },
    onError: (err) => {
      setApiError(getErrorMessage(err, 'Không thể lưu giao dịch. Vui lòng thử lại.'));
    },
  });

  if (!isOpen) return null;

  const handleTabChange = (nextType: TransactionType) => {
    setValue('type', nextType);
    setApiError(null);
    if (nextType === TransactionType.TRANSFER) {
      setValue('categoryId', '');
      const otherWallet = activeWallets.find((w) => w.id !== selectedWalletId);
      if (otherWallet) {
        setValue('toWalletId', otherWallet.id);
      }
    } else {
      setValue('toWalletId', '');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-card border border-border p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <h2 id="transaction-modal-title" className="text-lg font-bold text-foreground">
            {isEditing ? 'Chỉnh sửa giao dịch' : 'Ghi giao dịch mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="cursor-pointer rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Type Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-background p-1 border border-border">
          <button
            type="button"
            onClick={() => handleTabChange(TransactionType.EXPENSE)}
            className={`cursor-pointer flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
              selectedType === TransactionType.EXPENSE
                ? 'bg-destructive/15 text-destructive border border-destructive/40'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            Chi tiêu
          </button>
          <button
            type="button"
            onClick={() => handleTabChange(TransactionType.INCOME)}
            className={`cursor-pointer flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
              selectedType === TransactionType.INCOME
                ? 'bg-income/15 text-income border border-income/40'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
            Thu nhập
          </button>
          <button
            type="button"
            onClick={() => handleTabChange(TransactionType.TRANSFER)}
            className={`cursor-pointer flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
              selectedType === TransactionType.TRANSFER
                ? 'bg-transfer/15 text-transfer border border-transfer/40'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            Chuyển khoản
          </button>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
          >
            {apiError}
          </div>
        )}

        {activeWallets.length === 0 ? (
          <div className="mt-5 rounded-xl border border-border bg-background p-4 text-sm text-muted-foreground">
            Bạn chưa có ví nào đang hoạt động. Vui lòng tạo ví ở mục{' '}
            <span className="font-semibold text-amber-600 dark:text-amber-400">Ví</span> trước khi ghi giao dịch.
          </div>
        ) : (
          <form
            onSubmit={handleSubmit((values) => {
              setApiError(null);
              mutation.mutate(values);
            })}
            className="mt-5 space-y-4"
          >
            {/* Amount */}
            <div>
              <label htmlFor="tx-amount" className="block text-sm font-medium text-foreground">
                Số tiền (VND) <span className="text-destructive">*</span>
              </label>
              <input
                id="tx-amount"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                placeholder="Ví dụ: 150000"
                {...register('amount')}
                className="mt-1.5 block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base font-semibold text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
              {errors.amount && (
                <p className="mt-1 text-xs text-destructive">{errors.amount.message}</p>
              )}
            </div>

            {/* Wallet */}
            <div>
              <label htmlFor="tx-wallet" className="block text-sm font-medium text-foreground">
                {selectedType === TransactionType.TRANSFER ? 'Ví nguồn' : 'Ví'}{' '}
                <span className="text-destructive">*</span>
              </label>
              <select
                id="tx-wallet"
                {...register('walletId')}
                className="mt-1.5 block w-full cursor-pointer rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
              >
                <option value="">-- Chọn ví --</option>
                {activeWallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatCurrency(w.balance)})
                  </option>
                ))}
              </select>
              {errors.walletId && (
                <p className="mt-1 text-xs text-destructive">{errors.walletId.message}</p>
              )}
            </div>

            {/* Destination Wallet for TRANSFER, or Category for INCOME/EXPENSE */}
            {selectedType === TransactionType.TRANSFER ? (
              <div>
                <label htmlFor="tx-to-wallet" className="block text-sm font-medium text-foreground">
                  Ví đích <span className="text-destructive">*</span>
                </label>
                <select
                  id="tx-to-wallet"
                  {...register('toWalletId')}
                  className="mt-1.5 block w-full cursor-pointer rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
                >
                  <option value="">-- Chọn ví đích --</option>
                  {activeWallets
                    .filter((w) => w.id !== selectedWalletId)
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatCurrency(w.balance)})
                      </option>
                    ))}
                </select>
                {errors.toWalletId && (
                  <p className="mt-1 text-xs text-destructive">{errors.toWalletId.message}</p>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-foreground">
                  Danh mục <span className="text-destructive">*</span>
                </label>
                <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                  {filteredCategories.map((cat) => {
                    const isSelected = selectedCategoryId === cat.id;
                    const color = cat.color || '#f59e0b';
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setValue('categoryId', cat.id, { shouldValidate: true })}
                        className={`cursor-pointer flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
                          isSelected
                            ? 'border-primary bg-amber-500/15 text-foreground'
                            : 'border-border bg-background text-muted-foreground hover:border-muted-foreground/50 hover:text-foreground'
                        }`}
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                          style={{ backgroundColor: `${color}22`, color }}
                        >
                          <DynamicIcon name={cat.icon} className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.categoryId && (
                  <p className="mt-1 text-xs text-destructive">{errors.categoryId.message}</p>
                )}
              </div>
            )}

            {/* Occurred At */}
            <div>
              <label htmlFor="tx-occurred-at" className="block text-sm font-medium text-foreground">
                Ngày giao dịch <span className="text-destructive">*</span>
              </label>
              <input
                id="tx-occurred-at"
                type="date"
                {...register('occurredAt')}
                className="mt-1.5 block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
              {errors.occurredAt && (
                <p className="mt-1 text-xs text-destructive">{errors.occurredAt.message}</p>
              )}
            </div>

            {/* Note */}
            <div>
              <label htmlFor="tx-note" className="block text-sm font-medium text-foreground">
                Ghi chú
              </label>
              <input
                id="tx-note"
                type="text"
                maxLength={500}
                placeholder="Nhập ghi chú (tùy chọn)..."
                {...register('note')}
                className="mt-1.5 block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
              {errors.note && (
                <p className="mt-1 text-xs text-destructive">{errors.note.message}</p>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={mutation.isPending}
                className="cursor-pointer rounded-xl border border-border bg-muted px-4 py-2.5 text-sm font-medium text-foreground hover:bg-border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={mutation.isPending}
                className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-card disabled:opacity-50"
              >
                {mutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                {isEditing ? 'Lưu thay đổi' : 'Ghi giao dịch'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
