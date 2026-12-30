'use client';

import React, { useState } from 'react';
import { CategoryBreakdownItem } from '@finance/shared-types';
import { PieChart } from 'lucide-react';
import { formatCurrency } from '@/lib/format';
import { DynamicIcon } from '@/lib/icons';

interface CategoryBreakdownChartProps {
  items: CategoryBreakdownItem[];
  totalAmount: number;
  mode: 'EXPENSE' | 'INCOME';
}

const FALLBACK_COLORS = [
  '#f59e0b',
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f97316',
  '#64748b',
];

export function CategoryBreakdownChart({
  items,
  totalAmount,
  mode,
}: CategoryBreakdownChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (items.length === 0 || totalAmount <= 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground mb-3">
          <PieChart className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-foreground">
          Chưa có dữ liệu {mode === 'EXPENSE' ? 'chi tiêu' : 'thu nhập'} trong tháng này
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Ghi giao dịch mới để xem cơ cấu theo từng danh mục.
        </p>
      </div>
    );
  }

  const size = 192;
  const center = size / 2;
  const radius = 70;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = items.map((item, idx) => {
    const ratio = totalAmount > 0 ? item.amount / totalAmount : 0;
    const segmentLength = ratio * circumference;
    const dashArray = `${segmentLength} ${circumference - segmentLength}`;
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += segmentLength;

    return {
      ...item,
      color: item.categoryColor || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
      dashArray,
      dashOffset,
    };
  });

  const hoveredItem = segments.find((s) => s.categoryId === hoveredId) ?? null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
      <div className="sm:col-span-5 flex items-center justify-center">
        <div className="relative h-48 w-48">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`Biểu đồ cơ cấu ${mode === 'EXPENSE' ? 'chi tiêu' : 'thu nhập'} theo danh mục`}
          >
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke="var(--color-muted)"
              strokeWidth={strokeWidth}
            />
            {segments.map((seg) => {
              const isDimmed = hoveredId !== null && hoveredId !== seg.categoryId;
              return (
                <circle
                  key={seg.categoryId}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={hoveredId === seg.categoryId ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  strokeLinecap="butt"
                  className="cursor-pointer transition-all duration-200"
                  style={{ opacity: isDimmed ? 0.35 : 1 }}
                  onMouseEnter={() => setHoveredId(seg.categoryId)}
                  onMouseLeave={() => setHoveredId(null)}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {hoveredItem
                ? hoveredItem.categoryName
                : mode === 'EXPENSE'
                  ? 'Tổng chi'
                  : 'Tổng thu'}
            </span>
            <span className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
              {formatCurrency(hoveredItem ? hoveredItem.amount : totalAmount)}
            </span>
            {hoveredItem && (
              <span className="mt-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                {hoveredItem.percentage.toFixed(1)}%
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="sm:col-span-7 space-y-3 max-h-64 overflow-y-auto pr-1">
        {segments.map((seg) => {
          const isActive = hoveredId === seg.categoryId;
          return (
            <div
              key={seg.categoryId}
              onMouseEnter={() => setHoveredId(seg.categoryId)}
              onMouseLeave={() => setHoveredId(null)}
              className={`cursor-pointer rounded-xl p-2.5 transition-colors duration-200 ${
                isActive ? 'bg-muted' : 'hover:bg-muted/60'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${seg.color}22`, color: seg.color }}
                  >
                    <DynamicIcon name={seg.categoryIcon} className="h-4 w-4" />
                  </span>
                  <span className="truncate text-sm font-medium text-foreground">
                    {seg.categoryName}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-semibold text-foreground tabular-nums">
                    {formatCurrency(seg.amount)}
                  </span>
                  <span className="ml-2 text-xs font-medium text-muted-foreground tabular-nums">
                    {seg.percentage.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-background">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(2, seg.percentage))}%`,
                    backgroundColor: seg.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
