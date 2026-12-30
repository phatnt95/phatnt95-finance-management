'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { DashboardSummaryResponse, TransactionType } from '@finance/shared-types';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Scale,
  Wallet,
} from 'lucide-react';
import { AppShell, useAppShell } from '@/components/AppShell';
import { CategoryBreakdownChart } from '@/components/CategoryBreakdownChart';
import { apiFetch, getErrorMessage } from '@/lib/api';
import {
  formatCurrency,
  formatDateTime,
  formatMonthLabel,
  getCurrentMonth,
  shiftMonth,
} from '@/lib/format';
import { DynamicIcon } from '@/lib/icons';

function DashboardContent() {
  const { user, openCreateTransaction, openEditTransaction } = useAppShell();
  const [month, setMonth] = useState<string>(() => getCurrentMonth());
  const [chartMode, setChartMode] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');

  const timeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh';
    } catch {
      return 'Asia/Ho_Chi_Minh';
    }
  }, []);

  const {
    data: summary,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['dashboard', { month, timeZone }],
    queryFn: () =>
      apiFetch<DashboardSummaryResponse>(
        `/dashboard/summary?month=${encodeURIComponent(month)}&timeZone=${encodeURIComponent(
          timeZone,
        )}&recentLimit=5`,
      ),
  });

  const breakdownItems =
    chartMode === 'EXPENSE'
      ? (summary?.expenseByCategory ?? [])
      : (summary?.incomeByCategory ?? []);

  const breakdownTotal =
    chartMode === 'EXPENSE' ? (summary?.totalExpense ?? 0) : (summary?.totalIncome ?? 0);

  return (
    <div className="space-y-6">
      {/* Header & Month Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Tổng quan tài chính
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Xin chào, <span className="font-medium text-foreground">{user.displayName}</span>
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <div className="inline-flex items-center rounded-xl border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setMonth((prev) => shiftMonth(prev, -1))}
              aria-label="Tháng trước"
              className="cursor-pointer rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[130px] text-center text-sm font-semibold text-foreground">
              {formatMonthLabel(month)}
            </span>
            <button
              type="button"
              onClick={() => setMonth((prev) => shiftMonth(prev, 1))}
              aria-label="Tháng sau"
              className="cursor-pointer rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => openCreateTransaction()}
            className="hidden sm:inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Ghi giao dịch
          </button>
        </div>
      </div>

      {isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          <span>{getErrorMessage(error, 'Không thể tải dữ liệu tổng quan.')}</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer self-start sm:self-auto rounded-lg border border-destructive/50 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-white hover:bg-destructive/20 transition-colors duration-200"
          >
            Thử lại
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
        </div>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-border bg-card p-5 transition-colors duration-200 hover:border-muted-foreground/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Tổng số dư các ví
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold text-foreground tabular-nums">
                {formatCurrency(summary?.totalBalance ?? 0)}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 transition-colors duration-200 hover:border-muted-foreground/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Tổng Thu trong tháng
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-income/15 text-income">
                  <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold text-income tabular-nums">
                +{formatCurrency(summary?.totalIncome ?? 0)}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 transition-colors duration-200 hover:border-muted-foreground/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Tổng Chi trong tháng
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-destructive/15 text-destructive">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold text-destructive tabular-nums">
                -{formatCurrency(summary?.totalExpense ?? 0)}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 transition-colors duration-200 hover:border-muted-foreground/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Chênh lệch (Thu - Chi)
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-700 dark:text-violet-300">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p
                className={`mt-3 text-2xl font-bold tabular-nums ${
                  (summary?.netIncome ?? 0) >= 0 ? 'text-income' : 'text-destructive'
                }`}
              >
                {(summary?.netIncome ?? 0) > 0 ? '+' : ''}
                {formatCurrency(summary?.netIncome ?? 0)}
              </p>
            </div>
          </div>

          {/* Chart + Recent Transactions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Category Breakdown */}
            <section className="lg:col-span-7 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="text-base font-semibold text-foreground">
                  Cơ cấu theo danh mục
                </h2>
                <div className="inline-flex rounded-xl border border-border bg-background p-1">
                  <button
                    type="button"
                    onClick={() => setChartMode('EXPENSE')}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
                      chartMode === 'EXPENSE'
                        ? 'bg-destructive/15 text-destructive'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Chi tiêu
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode('INCOME')}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring ${
                      chartMode === 'INCOME'
                        ? 'bg-income/15 text-income'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Thu nhập
                  </button>
                </div>
              </div>

              <CategoryBreakdownChart
                items={breakdownItems}
                totalAmount={breakdownTotal}
                mode={chartMode}
              />
            </section>

            {/* Recent Transactions */}
            <section className="lg:col-span-5 rounded-2xl border border-border bg-card p-5 sm:p-6 flex flex-col">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-base font-semibold text-foreground">
                  Giao dịch gần nhất
                </h2>
                <Link
                  href="/transactions"
                  className="cursor-pointer inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:text-amber-500 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring rounded"
                >
                  Xem tất cả
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {!summary?.recentTransactions || summary.recentTransactions.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
                  <p className="text-sm font-medium text-foreground">
                    Chưa có giao dịch nào
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Bắt đầu ghi thu chi để theo dõi dòng tiền của bạn.
                  </p>
                  <button
                    type="button"
                    onClick={() => openCreateTransaction()}
                    className="mt-4 cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-amber-400 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Ghi giao dịch
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {summary.recentTransactions.map((tx) => {
                    const isTransfer = tx.type === TransactionType.TRANSFER;
                    const isIncome = tx.type === TransactionType.INCOME;
                    const color = isTransfer
                      ? '#0EA5E9'
                      : tx.categoryColor || (isIncome ? '#10B981' : '#EF4444');

                    return (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => openEditTransaction(tx)}
                        className="cursor-pointer w-full flex items-center justify-between gap-3 py-3 text-left hover:bg-muted/60 -mx-2 px-2 rounded-xl transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                            style={{ backgroundColor: `${color}22`, color }}
                          >
                            {isTransfer ? (
                              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <DynamicIcon name={tx.categoryIcon} className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {isTransfer ? 'Chuyển khoản' : tx.categoryName || 'Danh mục'}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {isTransfer
                                ? `${tx.walletName} → ${tx.toWalletName ?? ''}`
                                : tx.walletName}
                              {' · '}
                              {formatDateTime(tx.occurredAt)}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 text-sm font-semibold tabular-nums ${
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
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <AppShell>
      <DashboardContent />
    </AppShell>
  );
}
