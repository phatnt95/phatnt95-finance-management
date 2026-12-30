'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { WalletListResponse, WalletResponse, WalletType } from '@finance/shared-types';
import {
  Archive,
  ArchiveRestore,
  Loader2,
  Pencil,
  Plus,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import { AppShell, useAppShell } from '@/components/AppShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { formatCurrency, WALLET_TYPE_LABELS } from '@/lib/format';
import { COLOR_OPTIONS, DynamicIcon, WALLET_ICON_OPTIONS } from '@/lib/icons';

const walletSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Tên ví không được để trống')
      .max(100, 'Tên ví tối đa 100 ký tự'),
    type: z.nativeEnum(WalletType),
    initialBalance: z.string().refine((val) => {
      if (val === '') return true;
      const num = Number(val);
      return Number.isInteger(num);
    }, 'Số dư ban đầu phải là số nguyên'),
    icon: z.string().min(1),
    color: z.string().min(1),
  })
  .superRefine((data, ctx) => {
    const balance = data.initialBalance === '' ? 0 : Number(data.initialBalance);
    if (data.type !== WalletType.CREDIT_CARD && balance < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Số dư ban đầu không được âm đối với loại ví này',
        path: ['initialBalance'],
      });
    }
  });

type WalletFormValues = z.infer<typeof walletSchema>;

function WalletFormModal({
  isOpen,
  onClose,
  editingWallet,
}: {
  isOpen: boolean;
  onClose: () => void;
  editingWallet: WalletResponse | null;
}) {
  const queryClient = useQueryClient();
  const [apiError, setApiError] = useState<string | null>(null);
  const isEditing = Boolean(editingWallet);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<WalletFormValues>({
    resolver: zodResolver(walletSchema),
    defaultValues: {
      name: '',
      type: WalletType.CASH,
      initialBalance: '0',
      icon: 'Wallet',
      color: '#f59e0b',
    },
  });

  const selectedIcon = watch('icon');
  const selectedColor = watch('color');

  useEffect(() => {
    if (!isOpen) return;
    setApiError(null);
    if (editingWallet) {
      reset({
        name: editingWallet.name,
        type: editingWallet.type,
        initialBalance: String(editingWallet.initialBalance),
        icon: editingWallet.icon || 'Wallet',
        color: editingWallet.color || '#f59e0b',
      });
    } else {
      reset({
        name: '',
        type: WalletType.CASH,
        initialBalance: '0',
        icon: 'Wallet',
        color: '#f59e0b',
      });
    }
  }, [isOpen, editingWallet, reset]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const mutation = useMutation({
    mutationFn: async (values: WalletFormValues) => {
      if (isEditing && editingWallet) {
        return apiFetch<WalletResponse>(`/wallets/${editingWallet.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: values.name.trim(),
            type: values.type,
            icon: values.icon,
            color: values.color,
          }),
        });
      }

      const initialBalance = values.initialBalance === '' ? 0 : Number(values.initialBalance);
      return apiFetch<WalletResponse>('/wallets', {
        method: 'POST',
        body: JSON.stringify({
          name: values.name.trim(),
          type: values.type,
          initialBalance,
          icon: values.icon,
          color: values.color,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onClose();
    },
    onError: (err) => {
      setApiError(getErrorMessage(err, 'Không thể lưu ví. Vui lòng thử lại.'));
    },
  });

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-card border border-border p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <h2 id="wallet-modal-title" className="text-lg font-bold text-foreground">
            {isEditing ? 'Chỉnh sửa ví' : 'Tạo ví mới'}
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

        {apiError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
          >
            {apiError}
          </div>
        )}

        <form
          onSubmit={handleSubmit((values) => {
            setApiError(null);
            mutation.mutate(values);
          })}
          className="mt-5 space-y-4"
        >
          <div>
            <label htmlFor="wallet-name" className="block text-sm font-medium text-foreground">
              Tên ví <span className="text-destructive">*</span>
            </label>
            <input
              id="wallet-name"
              type="text"
              placeholder="Ví dụ: Tiền mặt, Vietcombank..."
              {...register('name')}
              className="mt-1.5 block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
            />
            {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="wallet-type" className="block text-sm font-medium text-foreground">
              Loại ví <span className="text-destructive">*</span>
            </label>
            <select
              id="wallet-type"
              {...register('type')}
              className="mt-1.5 block w-full cursor-pointer rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
            >
              {Object.values(WalletType).map((type) => (
                <option key={type} value={type}>
                  {WALLET_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>

          {!isEditing && (
            <div>
              <label htmlFor="wallet-balance" className="block text-sm font-medium text-foreground">
                Số dư ban đầu (VND)
              </label>
              <input
                id="wallet-balance"
                type="number"
                step={1}
                placeholder="0"
                {...register('initialBalance')}
                className="mt-1.5 block w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
              {errors.initialBalance && (
                <p className="mt-1 text-xs text-destructive">{errors.initialBalance.message}</p>
              )}
            </div>
          )}

          <div>
            <span className="block text-sm font-medium text-foreground">Biểu tượng</span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {WALLET_ICON_OPTIONS.map((opt) => {
                const isSelected = selectedIcon === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setValue('icon', opt.name)}
                    aria-label={opt.label}
                    className={`cursor-pointer flex h-10 w-10 items-center justify-center rounded-xl border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
                      isSelected
                        ? 'border-primary bg-amber-500/20 text-amber-600 dark:text-amber-400'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <DynamicIcon name={opt.name} className="h-5 w-5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-foreground">Màu sắc</span>
            <div className="mt-1.5 flex flex-wrap gap-2.5">
              {COLOR_OPTIONS.map((color) => {
                const isSelected = selectedColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setValue('color', color)}
                    aria-label={`Chọn màu ${color}`}
                    className={`cursor-pointer h-8 w-8 rounded-full border-2 transition-transform duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
                      isSelected ? 'border-foreground scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={mutation.isPending}
              className="cursor-pointer rounded-xl border border-border bg-muted px-4 py-2.5 text-sm font-medium text-foreground hover:bg-border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
            >
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isEditing ? 'Lưu thay đổi' : 'Tạo ví'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function WalletsContent() {
  const queryClient = useQueryClient();
  const { openCreateTransaction } = useAppShell();
  const [includeArchived, setIncludeArchived] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<WalletResponse | null>(null);
  const [archivingWallet, setArchivingWallet] = useState<WalletResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: walletList,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['wallets', { includeArchived }],
    queryFn: () => apiFetch<WalletListResponse>(`/wallets?includeArchived=${includeArchived}`),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<WalletResponse>(`/wallets/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setArchivingWallet(null);
      setActionError(null);
    },
    onError: (err) => {
      setActionError(getErrorMessage(err, 'Không thể lưu trữ ví.'));
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<WalletResponse>(`/wallets/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ archived: false }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setActionError(null);
    },
    onError: (err) => {
      setActionError(getErrorMessage(err, 'Không thể khôi phục ví.'));
    },
  });

  const wallets = walletList?.wallets ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Ví & Tài khoản</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tổng số dư khả dụng:{' '}
            <span className="font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {formatCurrency(walletList?.totalBalance ?? 0)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs sm:text-sm font-medium text-foreground">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => setIncludeArchived(e.target.checked)}
              className="h-4 w-4 rounded border-border bg-background accent-amber-500"
            />
            Hiện ví đã lưu trữ
          </label>

          <button
            type="button"
            onClick={() => {
              setEditingWallet(null);
              setIsModalOpen(true);
            }}
            className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo ví mới
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          {actionError}
        </div>
      )}

      {isError && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          {getErrorMessage(error, 'Không thể tải danh sách ví.')}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        </div>
      ) : wallets.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-amber-600 dark:text-amber-400 mb-3">
            <WalletIcon className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-base font-semibold text-foreground">Chưa có ví nào</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tạo ví tiền mặt, tài khoản ngân hàng hoặc ví điện tử để bắt đầu quản lý.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingWallet(null);
              setIsModalOpen(true);
            }}
            className="mt-4 cursor-pointer inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tạo ví mới
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {wallets.map((w) => {
            const color = w.color || '#f59e0b';
            return (
              <div
                key={w.id}
                className={`rounded-2xl border bg-card p-5 flex flex-col justify-between transition-colors duration-200 ${
                  w.archived
                    ? 'border-border/60 opacity-70'
                    : 'border-border hover:border-muted-foreground/50'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: `${color}22`, color }}
                      >
                        <DynamicIcon name={w.icon || 'Wallet'} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-foreground">{w.name}</h2>
                        <p className="text-xs text-muted-foreground">{WALLET_TYPE_LABELS[w.type]}</p>
                      </div>
                    </div>

                    {w.archived && (
                      <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        Đã lưu trữ
                      </span>
                    )}
                  </div>

                  <div className="mt-5">
                    <p className="text-xs text-muted-foreground">Số dư hiện tại</p>
                    <p
                      className={`mt-1 text-2xl font-bold tabular-nums ${
                        w.balance < 0 ? 'text-destructive' : 'text-foreground'
                      }`}
                    >
                      {formatCurrency(w.balance)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-border flex items-center justify-between gap-2">
                  {!w.archived ? (
                    <button
                      type="button"
                      onClick={() => openCreateTransaction(w.id)}
                      className="cursor-pointer text-xs font-semibold text-amber-600 dark:text-amber-400 hover:text-amber-500 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring rounded"
                    >
                      + Ghi giao dịch
                    </button>
                  ) : (
                    <span className="text-xs text-muted-foreground">Không thể ghi giao dịch</span>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWallet(w);
                        setIsModalOpen(true);
                      }}
                      aria-label={`Sửa ví ${w.name}`}
                      className="cursor-pointer rounded-lg border border-border bg-background p-2 text-muted-foreground hover:border-primary hover:text-amber-600 dark:hover:text-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {w.archived ? (
                      <button
                        type="button"
                        disabled={restoreMutation.isPending}
                        onClick={() => restoreMutation.mutate(w.id)}
                        aria-label={`Khôi phục ví ${w.name}`}
                        className="cursor-pointer rounded-lg border border-border bg-background p-2 text-muted-foreground hover:border-income hover:text-income transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          setArchivingWallet(w);
                        }}
                        aria-label={`Lưu trữ ví ${w.name}`}
                        className="cursor-pointer rounded-lg border border-border bg-background p-2 text-muted-foreground hover:border-destructive hover:text-destructive transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <Archive className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <WalletFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingWallet(null);
        }}
        editingWallet={editingWallet}
      />

      <ConfirmDialog
        isOpen={Boolean(archivingWallet)}
        title="Lưu trữ ví"
        description={`Bạn có muốn lưu trữ ví "${archivingWallet?.name ?? ''}"? Ví đã lưu trữ sẽ không hiển thị khi ghi giao dịch mới nhưng vẫn giữ nguyên lịch sử.`}
        confirmLabel="Lưu trữ"
        variant="danger"
        isLoading={archiveMutation.isPending}
        onConfirm={() => archivingWallet && archiveMutation.mutate(archivingWallet.id)}
        onCancel={() => setArchivingWallet(null)}
      />
    </div>
  );
}

export default function WalletsPage() {
  return (
    <AppShell>
      <WalletsContent />
    </AppShell>
  );
}
