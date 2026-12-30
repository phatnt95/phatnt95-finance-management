'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CategoryResponse, CategoryType } from '@finance/shared-types';
import {
  Archive,
  ArchiveRestore,
  Loader2,
  Pencil,
  Plus,
  Tags,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ApiError, apiFetch, getErrorMessage } from '@/lib/api';
import { CATEGORY_ICON_OPTIONS, COLOR_OPTIONS, DynamicIcon } from '@/lib/icons';

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Tên danh mục không được để trống')
    .max(100, 'Tên danh mục tối đa 100 ký tự'),
  type: z.nativeEnum(CategoryType),
  icon: z.string().min(1),
  color: z.string().min(1),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

function CategoryFormModal({
  isOpen,
  onClose,
  defaultType,
  editingCategory,
}: {
  isOpen: boolean;
  onClose: () => void;
  defaultType: CategoryType;
  editingCategory: CategoryResponse | null;
}) {
  const queryClient = useQueryClient();
  const [apiError, setApiError] = useState<string | null>(null);
  const isEditing = Boolean(editingCategory);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      type: defaultType,
      icon: 'Tag',
      color: '#f59e0b',
    },
  });

  const selectedIcon = watch('icon');
  const selectedColor = watch('color');

  useEffect(() => {
    if (!isOpen) return;
    setApiError(null);
    if (editingCategory) {
      reset({
        name: editingCategory.name,
        type: editingCategory.type,
        icon: editingCategory.icon || 'Tag',
        color: editingCategory.color || '#f59e0b',
      });
    } else {
      reset({
        name: '',
        type: defaultType,
        icon: defaultType === CategoryType.EXPENSE ? 'Utensils' : 'Briefcase',
        color: defaultType === CategoryType.EXPENSE ? '#f97316' : '#10b981',
      });
    }
  }, [isOpen, editingCategory, defaultType, reset]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const mutation = useMutation({
    mutationFn: async (values: CategoryFormValues) => {
      if (isEditing && editingCategory) {
        return apiFetch<CategoryResponse>(`/categories/${editingCategory.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: values.name.trim(),
            icon: values.icon,
            color: values.color,
          }),
        });
      }

      return apiFetch<CategoryResponse>('/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: values.name.trim(),
          type: values.type,
          icon: values.icon,
          color: values.color,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.statusCode === 409) {
        setApiError('Tên danh mục này đã tồn tại trong cùng loại thu/chi.');
        return;
      }
      setApiError(getErrorMessage(err, 'Không thể lưu danh mục. Vui lòng thử lại.'));
    },
  });

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-[#222735] border border-[#334155] p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <h2 id="category-modal-title" className="text-lg font-bold text-[#F8FAFC]">
            {isEditing ? 'Chỉnh sửa danh mục' : 'Tạo danh mục mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="cursor-pointer rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#272F42] hover:text-[#F8FAFC] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {apiError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#FCA5A5]"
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
            <label htmlFor="category-name" className="block text-sm font-medium text-[#F8FAFC]">
              Tên danh mục <span className="text-[#EF4444]">*</span>
            </label>
            <input
              id="category-name"
              type="text"
              placeholder="Ví dụ: Cà phê, Tiền thưởng..."
              {...register('name')}
              className="mt-1.5 block w-full rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30"
            />
            {errors.name && <p className="mt-1 text-xs text-[#EF4444]">{errors.name.message}</p>}
          </div>

          {!isEditing && (
            <div>
              <label htmlFor="category-type" className="block text-sm font-medium text-[#F8FAFC]">
                Loại danh mục <span className="text-[#EF4444]">*</span>
              </label>
              <select
                id="category-type"
                {...register('type')}
                className="mt-1.5 block w-full cursor-pointer rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30"
              >
                <option value={CategoryType.EXPENSE}>Chi tiêu</option>
                <option value={CategoryType.INCOME}>Thu nhập</option>
              </select>
            </div>
          )}

          <div>
            <span className="block text-sm font-medium text-[#F8FAFC]">Biểu tượng</span>
            <div className="mt-1.5 grid grid-cols-5 sm:grid-cols-7 gap-2 max-h-40 overflow-y-auto pr-1">
              {CATEGORY_ICON_OPTIONS.map((opt) => {
                const isSelected = selectedIcon === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setValue('icon', opt.name)}
                    aria-label={opt.label}
                    title={opt.label}
                    className={`cursor-pointer flex h-10 w-full items-center justify-center rounded-xl border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] ${
                      isSelected
                        ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#F59E0B]'
                        : 'border-[#334155] bg-[#0F172A] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <DynamicIcon name={opt.name} className="h-5 w-5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-[#F8FAFC]">Màu sắc</span>
            <div className="mt-1.5 flex flex-wrap gap-2.5">
              {COLOR_OPTIONS.map((color) => {
                const isSelected = selectedColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setValue('color', color)}
                    aria-label={`Chọn màu ${color}`}
                    className={`cursor-pointer h-8 w-8 rounded-full border-2 transition-transform duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] ${
                      isSelected ? 'border-white scale-110' : 'border-transparent'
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
              className="cursor-pointer rounded-xl border border-[#334155] bg-[#272F42] px-4 py-2.5 text-sm font-medium text-[#F8FAFC] hover:bg-[#334155] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#FBBF24] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] disabled:opacity-50"
            >
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isEditing ? 'Lưu thay đổi' : 'Tạo danh mục'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CategoriesContent() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<CategoryType>(CategoryType.EXPENSE);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryResponse | null>(null);
  const [archivingCategory, setArchivingCategory] = useState<CategoryResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: categories,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['categories', { type: activeTab, includeArchived }],
    queryFn: () =>
      apiFetch<CategoryResponse[]>(
        `/categories?type=${activeTab}&includeArchived=${includeArchived}`,
      ),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<CategoryResponse>(`/categories/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setArchivingCategory(null);
      setActionError(null);
    },
    onError: (err) => {
      setActionError(getErrorMessage(err, 'Không thể lưu trữ danh mục.'));
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<CategoryResponse>(`/categories/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ archived: false }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setActionError(null);
    },
    onError: (err) => {
      setActionError(getErrorMessage(err, 'Không thể khôi phục danh mục.'));
    },
  });

  const items = categories ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Danh mục thu chi</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Tùy chỉnh danh mục chi tiêu và thu nhập theo nhu cầu cá nhân.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingCategory(null);
            setIsModalOpen(true);
          }}
          className="cursor-pointer self-start sm:self-auto inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#FBBF24] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tạo danh mục
        </button>
      </div>

      {/* Tabs & Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#334155] bg-[#222735] p-1">
          <button
            type="button"
            onClick={() => setActiveTab(CategoryType.EXPENSE)}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] ${
              activeTab === CategoryType.EXPENSE
                ? 'bg-[#EF4444]/20 text-[#EF4444]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Chi tiêu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab(CategoryType.INCOME)}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] ${
              activeTab === CategoryType.INCOME
                ? 'bg-[#10B981]/20 text-[#10B981]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Thu nhập
          </button>
        </div>

        <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-[#334155] bg-[#222735] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#F8FAFC]">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="h-4 w-4 rounded border-[#334155] bg-[#0F172A] accent-[#F59E0B]"
          />
          Hiện danh mục đã lưu trữ
        </label>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-4 text-sm text-[#FCA5A5]"
        >
          {actionError}
        </div>
      )}

      {isError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-4 text-sm text-[#FCA5A5]"
        >
          {getErrorMessage(error, 'Không thể tải danh sách danh mục.')}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#F59E0B]" aria-hidden="true" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#334155] bg-[#222735] p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#272F42] text-[#F59E0B] mb-3">
            <Tags className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-base font-semibold text-[#F8FAFC]">Chưa có danh mục nào</p>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Tạo danh mục mới để phân loại các khoản{' '}
            {activeTab === CategoryType.EXPENSE ? 'chi tiêu' : 'thu nhập'} của bạn.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((cat) => {
            const color = cat.color || '#f59e0b';
            return (
              <div
                key={cat.id}
                className={`rounded-2xl border bg-[#222735] p-4 flex items-center justify-between gap-3 transition-colors duration-200 ${
                  cat.archived
                    ? 'border-[#334155]/60 opacity-70'
                    : 'border-[#334155] hover:border-[#475569]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${color}22`, color }}
                  >
                    <DynamicIcon name={cat.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F8FAFC]">{cat.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {cat.isDefault && (
                        <span className="rounded-md bg-[#F59E0B]/15 px-2 py-0.5 text-[11px] font-medium text-[#F59E0B]">
                          Mặc định
                        </span>
                      )}
                      {cat.archived && (
                        <span className="rounded-md bg-[#272F42] px-2 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                          Đã lưu trữ
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategory(cat);
                      setIsModalOpen(true);
                    }}
                    aria-label={`Sửa danh mục ${cat.name}`}
                    className="cursor-pointer rounded-lg border border-[#334155] bg-[#0F172A] p-2 text-[#94A3B8] hover:border-[#F59E0B] hover:text-[#F59E0B] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>

                  {cat.archived ? (
                    <button
                      type="button"
                      disabled={restoreMutation.isPending}
                      onClick={() => restoreMutation.mutate(cat.id)}
                      aria-label={`Khôi phục danh mục ${cat.name}`}
                      className="cursor-pointer rounded-lg border border-[#334155] bg-[#0F172A] p-2 text-[#94A3B8] hover:border-[#10B981] hover:text-[#10B981] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                    >
                      <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null);
                        setArchivingCategory(cat);
                      }}
                      aria-label={`Lưu trữ danh mục ${cat.name}`}
                      className="cursor-pointer rounded-lg border border-[#334155] bg-[#0F172A] p-2 text-[#94A3B8] hover:border-[#EF4444] hover:text-[#EF4444] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                    >
                      <Archive className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CategoryFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingCategory(null);
        }}
        defaultType={activeTab}
        editingCategory={editingCategory}
      />

      <ConfirmDialog
        isOpen={Boolean(archivingCategory)}
        title="Lưu trữ danh mục"
        description={`Bạn có muốn lưu trữ danh mục "${archivingCategory?.name ?? ''}"? Danh mục đã lưu trữ sẽ không hiển thị khi ghi giao dịch mới.`}
        confirmLabel="Lưu trữ"
        variant="danger"
        isLoading={archiveMutation.isPending}
        onConfirm={() => archivingCategory && archiveMutation.mutate(archivingCategory.id)}
        onCancel={() => setArchivingCategory(null)}
      />
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <AppShell>
      <CategoriesContent />
    </AppShell>
  );
}
