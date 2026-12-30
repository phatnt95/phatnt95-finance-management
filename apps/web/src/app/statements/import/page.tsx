'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CategoryResponse,
  CategoryType,
  ImportStatementResponse,
  ParseStatementResponse,
  WalletListResponse,
} from '@finance/shared-types';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCode2,
  FileText,
  FileUp,
  Loader2,
  UploadCloud,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, apiUpload, getErrorMessage } from '@/lib/api';
import { formatCurrency, toLocalDateTimeInputValue } from '@/lib/format';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

interface EditableStatementRow {
  id: string;
  selected: boolean;
  type: CategoryType;
  amount: string;
  categoryId: string;
  occurredAtLocal: string;
  note: string;
  isPossibleDuplicate: boolean;
}

function StatementImportContent() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [walletId, setWalletId] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [rows, setRows] = useState<EditableStatementRow[]>([]);
  const [rawMarkdown, setRawMarkdown] = useState<string>('');
  const [showMarkdown, setShowMarkdown] = useState(false);
  const [hasParsed, setHasParsed] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const { data: walletList, isLoading: isLoadingWallets } = useQuery({
    queryKey: ['wallets', { includeArchived: false }],
    queryFn: () => apiFetch<WalletListResponse>('/wallets?includeArchived=false'),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories', { includeArchived: false }],
    queryFn: () => apiFetch<CategoryResponse[]>('/categories?includeArchived=false'),
  });

  const activeWallets = useMemo(
    () => (walletList?.wallets ?? []).filter((w) => !w.archived),
    [walletList],
  );

  const effectiveWalletId = walletId || activeWallets[0]?.id || '';

  const activeCategories = useMemo(
    () => (categories ?? []).filter((c) => !c.archived),
    [categories],
  );

  const incomeCategories = useMemo(
    () => activeCategories.filter((c) => c.type === CategoryType.INCOME),
    [activeCategories],
  );

  const expenseCategories = useMemo(
    () => activeCategories.filter((c) => c.type === CategoryType.EXPENSE),
    [activeCategories],
  );

  const parseMutation = useMutation({
    mutationFn: async () => {
      if (!effectiveWalletId) {
        throw new Error('Vui lòng chọn ví trước khi phân tích sao kê.');
      }
      if (!selectedFile) {
        throw new Error('Vui lòng chọn file sao kê PDF.');
      }
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('walletId', effectiveWalletId);
      return apiUpload<ParseStatementResponse>('/statements/parse-pdf', formData);
    },
    onSuccess: (data) => {
      setUploadError(null);
      setImportError(null);
      setRawMarkdown(data.rawMarkdownPreview);
      setHasParsed(true);
      setRows(
        data.items.map((item) => ({
          id: item.id,
          selected: true,
          type: item.type,
          amount: String(item.amount),
          categoryId: item.suggestedCategoryId ?? '',
          occurredAtLocal: toLocalDateTimeInputValue(item.occurredAt),
          note: item.note,
          isPossibleDuplicate: item.isPossibleDuplicate,
        })),
      );
    },
    onError: (err) => {
      setUploadError(getErrorMessage(err, 'Không thể phân tích file sao kê PDF.'));
    },
  });

  const importMutation = useMutation({
    mutationFn: async () => {
      const selectedRows = rows.filter((r) => r.selected);
      if (selectedRows.length === 0) {
        throw new Error('Vui lòng chọn ít nhất một giao dịch để nhập.');
      }
      if (selectedRows.length > 500) {
        throw new Error('Chỉ có thể nhập tối đa 500 giao dịch mỗi lần.');
      }

      const payloadItems = selectedRows.map((row, index) => {
        const amountNum = Number(row.amount);
        if (!Number.isInteger(amountNum) || amountNum <= 0) {
          throw new Error(`Dòng #${index + 1}: Số tiền phải là số nguyên dương.`);
        }
        if (!row.categoryId) {
          throw new Error(`Dòng #${index + 1}: Vui lòng chọn danh mục.`);
        }
        const dateObj = new Date(row.occurredAtLocal);
        if (Number.isNaN(dateObj.getTime())) {
          throw new Error(`Dòng #${index + 1}: Ngày giờ không hợp lệ.`);
        }
        return {
          type: row.type,
          amount: amountNum,
          categoryId: row.categoryId,
          occurredAt: dateObj.toISOString(),
          note: row.note.trim() || null,
        };
      });

      return apiFetch<ImportStatementResponse>('/statements/import', {
        method: 'POST',
        body: JSON.stringify({
          walletId: effectiveWalletId,
          items: payloadItems,
        }),
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['wallets'] }),
      ]);
      router.push('/transactions');
    },
    onError: (err) => {
      setImportError(getErrorMessage(err, 'Không thể nhập giao dịch. Vui lòng thử lại.'));
    },
  });

  const handleFilePicked = (file: File | null) => {
    setUploadError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setUploadError('Chỉ hỗ trợ file định dạng PDF (.pdf).');
      return;
    }
    if (file.size === 0) {
      setUploadError('File PDF không có dữ liệu.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError('Dung lượng file vượt quá giới hạn 10MB.');
      return;
    }
    setSelectedFile(file);
  };

  const updateRow = (id: string, patch: Partial<EditableStatementRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const allSelected = rows.length > 0 && rows.every((r) => r.selected);

  const summary = useMemo(() => {
    let selectedCount = 0;
    let totalIncome = 0;
    let totalExpense = 0;

    for (const row of rows) {
      if (!row.selected) continue;
      selectedCount += 1;
      const amt = Number(row.amount) || 0;
      if (row.type === CategoryType.INCOME) {
        totalIncome += amt;
      } else {
        totalExpense += amt;
      }
    }

    return { selectedCount, totalIncome, totalExpense };
  }, [rows]);

  const handleResetToUpload = () => {
    setHasParsed(false);
    setRows([]);
    setRawMarkdown('');
    setShowMarkdown(false);
    setImportError(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors duration-200 mb-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại lịch sử giao dịch
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
            Nhập sao kê PDF
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Tải lên sao kê ngân hàng PDF, tự động trích xuất giao dịch bằng markitdown và kiểm tra trước khi lưu.
          </p>
        </div>
      </div>

      {/* Step 1: Upload Card */}
      <div className="rounded-2xl border border-[#334155] bg-[#222735] p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#F59E0B]/15 text-xs font-bold text-[#F59E0B]">
              1
            </span>
            <h2 className="text-base font-semibold text-[#F8FAFC]">
              Chọn ví &amp; tải file sao kê PDF
            </h2>
          </div>

          {hasParsed && (
            <button
              type="button"
              onClick={handleResetToUpload}
              className="cursor-pointer text-xs font-medium text-[#94A3B8] hover:text-[#F59E0B] transition-colors duration-200"
            >
              Đổi file khác
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          {/* Wallet selector */}
          <div className="space-y-1.5">
            <label
              htmlFor="statement-wallet"
              className="block text-sm font-medium text-[#F8FAFC]"
            >
              Ví đích
            </label>
            <select
              id="statement-wallet"
              value={effectiveWalletId}
              onChange={(e) => setWalletId(e.target.value)}
              disabled={isLoadingWallets || parseMutation.isPending || importMutation.isPending}
              className="w-full rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-[#F59E0B]/30 transition-colors duration-200"
            >
              {activeWallets.length === 0 ? (
                <option value="">Chưa có ví khả dụng</option>
              ) : (
                activeWallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatCurrency(w.balance)})
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Drag & Drop PDF Input */}
          <div className="md:col-span-2 space-y-1.5">
            <span className="block text-sm font-medium text-[#F8FAFC]">
              File sao kê PDF (tối đa 10MB)
            </span>
            <label
              htmlFor="statement-pdf-input"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const droppedFile = e.dataTransfer.files?.[0] ?? null;
                handleFilePicked(droppedFile);
              }}
              className={`cursor-pointer flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border-2 border-dashed px-4 py-4 transition-colors duration-200 ${
                isDragging
                  ? 'border-[#F59E0B] bg-[#F59E0B]/10'
                  : 'border-[#334155] bg-[#0F172A] hover:border-[#F59E0B]/60'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#272F42] text-[#F59E0B]">
                  {selectedFile ? (
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <UploadCloud className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#F8FAFC]">
                    {selectedFile ? selectedFile.name : 'Kéo thả file PDF vào đây hoặc bấm để chọn'}
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    {selectedFile
                      ? `${(selectedFile.size / 1024).toFixed(1)} KB • PDF`
                      : 'Hỗ trợ PDF có text (không hỗ trợ PDF ảnh scan)'}
                  </p>
                </div>
              </div>

              <span className="shrink-0 rounded-lg border border-[#334155] bg-[#222735] px-3 py-1.5 text-xs font-medium text-[#F8FAFC]">
                Chọn file
              </span>

              <input
                id="statement-pdf-input"
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </div>

        {uploadError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#FCA5A5]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#EF4444]" aria-hidden="true" />
            <span>{uploadError}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={!selectedFile || !effectiveWalletId || parseMutation.isPending}
            onClick={() => parseMutation.mutate()}
            className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 inline-flex items-center gap-2 rounded-xl bg-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
          >
            {parseMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileUp className="h-4 w-4" aria-hidden="true" />
            )}
            {parseMutation.isPending ? 'Đang phân tích sao kê...' : 'Phân tích sao kê'}
          </button>
        </div>
      </div>

      {/* Step 2: Review & Import */}
      {hasParsed && (
        <div className="rounded-2xl border border-[#334155] bg-[#222735] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#8B5CF6]/20 text-xs font-bold text-[#A78BFA]">
                2
              </span>
              <div>
                <h2 className="text-base font-semibold text-[#F8FAFC]">
                  Xem trước &amp; chỉnh sửa giao dịch
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Phát hiện {rows.length} giao dịch • Đã chọn {summary.selectedCount} dòng
                </p>
              </div>
            </div>

            {rawMarkdown && (
              <button
                type="button"
                onClick={() => setShowMarkdown((prev) => !prev)}
                className="cursor-pointer self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] hover:border-[#F59E0B] transition-colors duration-200"
              >
                <FileCode2 className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                {showMarkdown ? 'Ẩn Markdown gốc' : 'Xem Markdown gốc'}
                {showMarkdown ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          {showMarkdown && rawMarkdown && (
            <div className="rounded-xl border border-[#334155] bg-[#0F172A] p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Nội dung Markdown từ markitdown
              </p>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words text-xs font-mono text-[#CBD5E1]">
                {rawMarkdown}
              </pre>
            </div>
          )}

          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#334155] bg-[#272F42] px-4 py-3">
              <p className="text-xs text-[#94A3B8]">Số giao dịch sẽ nhập</p>
              <p className="mt-0.5 text-lg font-bold text-[#F8FAFC]">{summary.selectedCount}</p>
            </div>
            <div className="rounded-xl border border-[#334155] bg-[#272F42] px-4 py-3">
              <p className="text-xs text-[#94A3B8]">Tổng thu</p>
              <p className="mt-0.5 text-lg font-bold text-emerald-400">
                +{formatCurrency(summary.totalIncome)}
              </p>
            </div>
            <div className="rounded-xl border border-[#334155] bg-[#272F42] px-4 py-3">
              <p className="text-xs text-[#94A3B8]">Tổng chi</p>
              <p className="mt-0.5 text-lg font-bold text-[#EF4444]">
                -{formatCurrency(summary.totalExpense)}
              </p>
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="rounded-xl border border-[#334155] bg-[#0F172A] p-8 text-center">
              <p className="text-sm font-medium text-[#F8FAFC]">
                Không tìm thấy giao dịch nào trong file PDF này.
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                File có thể là PDF dạng ảnh scan hoặc định dạng bảng chưa được nhận diện. Hãy kiểm tra phần &ldquo;Markdown gốc&rdquo; nếu có.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#334155]">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#334155] bg-[#272F42] text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                    <th className="px-3 py-3 w-10">
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả giao dịch"
                        checked={allSelected}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setRows((prev) => prev.map((r) => ({ ...r, selected: checked })));
                        }}
                        className="cursor-pointer h-4 w-4 rounded border-[#334155] bg-[#0F172A] accent-[#F59E0B]"
                      />
                    </th>
                    <th className="px-3 py-3 w-32">Loại</th>
                    <th className="px-3 py-3 w-36">Số tiền (₫)</th>
                    <th className="px-3 py-3 w-48">Danh mục</th>
                    <th className="px-3 py-3 w-48">Ngày giờ</th>
                    <th className="px-3 py-3">Ghi chú</th>
                    <th className="px-3 py-3 w-32">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#334155] bg-[#0F172A]">
                  {rows.map((row) => {
                    const rowCategories =
                      row.type === CategoryType.INCOME ? incomeCategories : expenseCategories;
                    const missingCategory = row.selected && !row.categoryId;

                    return (
                      <tr
                        key={row.id}
                        className={`transition-colors duration-150 ${
                          row.selected ? 'hover:bg-[#222735]/60' : 'opacity-50'
                        }`}
                      >
                        <td className="px-3 py-2.5 align-middle">
                          <input
                            type="checkbox"
                            aria-label={`Chọn giao dịch ${row.note}`}
                            checked={row.selected}
                            onChange={(e) => updateRow(row.id, { selected: e.target.checked })}
                            className="cursor-pointer h-4 w-4 rounded border-[#334155] bg-[#0F172A] accent-[#F59E0B]"
                          />
                        </td>

                        <td className="px-3 py-2.5 align-middle">
                          <select
                            value={row.type}
                            onChange={(e) => {
                              const nextType = e.target.value as CategoryType;
                              updateRow(row.id, {
                                type: nextType,
                                categoryId: '',
                              });
                            }}
                            className="w-full rounded-lg border border-[#334155] bg-[#222735] px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC] focus:border-[#F59E0B] focus:outline-none"
                          >
                            <option value={CategoryType.EXPENSE}>Chi tiêu</option>
                            <option value={CategoryType.INCOME}>Thu nhập</option>
                          </select>
                        </td>

                        <td className="px-3 py-2.5 align-middle">
                          <input
                            type="number"
                            min={1}
                            step={1}
                            value={row.amount}
                            onChange={(e) => updateRow(row.id, { amount: e.target.value })}
                            className="w-full rounded-lg border border-[#334155] bg-[#222735] px-2.5 py-1.5 text-xs font-mono text-[#F8FAFC] focus:border-[#F59E0B] focus:outline-none"
                          />
                        </td>

                        <td className="px-3 py-2.5 align-middle">
                          <select
                            value={row.categoryId}
                            onChange={(e) => updateRow(row.id, { categoryId: e.target.value })}
                            className={`w-full rounded-lg border bg-[#222735] px-2.5 py-1.5 text-xs text-[#F8FAFC] focus:border-[#F59E0B] focus:outline-none ${
                              missingCategory ? 'border-[#EF4444]' : 'border-[#334155]'
                            }`}
                          >
                            <option value="">-- Chọn danh mục --</option>
                            {rowCategories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-3 py-2.5 align-middle">
                          <input
                            type="datetime-local"
                            value={row.occurredAtLocal}
                            onChange={(e) => updateRow(row.id, { occurredAtLocal: e.target.value })}
                            className="w-full rounded-lg border border-[#334155] bg-[#222735] px-2.5 py-1.5 text-xs text-[#F8FAFC] focus:border-[#F59E0B] focus:outline-none"
                          />
                        </td>

                        <td className="px-3 py-2.5 align-middle">
                          <input
                            type="text"
                            maxLength={500}
                            value={row.note}
                            onChange={(e) => updateRow(row.id, { note: e.target.value })}
                            className="w-full rounded-lg border border-[#334155] bg-[#222735] px-2.5 py-1.5 text-xs text-[#F8FAFC] focus:border-[#F59E0B] focus:outline-none"
                          />
                        </td>

                        <td className="px-3 py-2.5 align-middle">
                          {row.isPossibleDuplicate ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B]/15 px-2.5 py-1 text-xs font-medium text-[#FBBF24]">
                              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                              Có thể trùng
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-400">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Mới
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {importError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#FCA5A5]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#EF4444]" aria-hidden="true" />
              <span>{importError}</span>
            </div>
          )}

          {rows.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetToUpload}
                className="cursor-pointer rounded-xl border border-[#334155] bg-transparent px-4 py-2.5 text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#94A3B8] transition-colors duration-200"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={summary.selectedCount === 0 || importMutation.isPending}
                onClick={() => importMutation.mutate()}
                className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 inline-flex items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#FBBF24] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
              >
                {importMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                {importMutation.isPending
                  ? 'Đang nhập giao dịch...'
                  : `Xác nhận nhập (${summary.selectedCount})`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function StatementImportPage() {
  return (
    <AppShell>
      <StatementImportContent />
    </AppShell>
  );
}
