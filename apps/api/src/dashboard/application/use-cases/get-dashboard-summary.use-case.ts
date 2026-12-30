import { BadRequestException, Injectable } from '@nestjs/common';
import {
  CategoryBreakdownItem,
  DashboardSummaryResponse,
  TransactionType,
} from '@finance/shared-types';
import {
  IDashboardRepository,
  MonthlyCategoryAggregate,
} from '../../domain/repositories/dashboard.repository.interface';
import { DashboardSummaryQueryDto } from '../dtos/dashboard-summary-query.dto';

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

function zonedMidnightToUtc(year: number, month: number, day: number, timeZone: string): Date {
  const utcGuess = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(utcGuess);
  const getPart = (type: string): number => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const hour = getPart('hour');

  const tzAsUtc = Date.UTC(
    getPart('year'),
    getPart('month') - 1,
    getPart('day'),
    hour === 24 ? 0 : hour,
    getPart('minute'),
    getPart('second'),
  );

  const offsetMs = tzAsUtc - utcGuess.getTime();
  return new Date(utcGuess.getTime() - offsetMs);
}

function getCurrentMonthInTimeZone(timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  return `${year}-${month}`;
}

function buildBreakdown(
  aggregates: MonthlyCategoryAggregate[],
  type: TransactionType,
  total: number,
): CategoryBreakdownItem[] {
  return aggregates
    .filter((item) => item.type === type)
    .sort((a, b) => (a.amount > b.amount ? -1 : a.amount < b.amount ? 1 : 0))
    .map((item) => {
      const amount = Number(item.amount);
      const percentage = total > 0 ? Math.round((amount / total) * 1000) / 10 : 0;
      return {
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        categoryIcon: item.categoryIcon,
        categoryColor: item.categoryColor,
        amount,
        percentage,
      };
    });
}

@Injectable()
export class GetDashboardSummaryUseCase {
  constructor(private readonly dashboardRepository: IDashboardRepository) {}

  async execute(
    userId: string,
    query: DashboardSummaryQueryDto,
  ): Promise<DashboardSummaryResponse> {
    const timeZone = query.timeZone || 'Asia/Ho_Chi_Minh';
    try {
      Intl.DateTimeFormat(undefined, { timeZone });
    } catch {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: `Invalid timeZone "${timeZone}"`,
        code: 'INVALID_TIMEZONE',
      });
    }

    const month = query.month ?? getCurrentMonthInTimeZone(timeZone);
    if (!MONTH_REGEX.test(month)) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'month must be in YYYY-MM format',
        code: 'INVALID_MONTH',
      });
    }

    const recentLimit = query.recentLimit ?? 5;
    const [yearStr, monthStr] = month.split('-');
    const year = Number(yearStr);
    const monthNum = Number(monthStr);

    const nextYear = monthNum === 12 ? year + 1 : year;
    const nextMonth = monthNum === 12 ? 1 : monthNum + 1;

    const startUtc = zonedMidnightToUtc(year, monthNum, 1, timeZone);
    const endUtc = zonedMidnightToUtc(nextYear, nextMonth, 1, timeZone);

    const data = await this.dashboardRepository.getMonthlySummaryData(
      userId,
      startUtc,
      endUtc,
      recentLimit,
    );

    const totalBalance = Number(data.totalBalance);
    const totalIncome = Number(data.totalIncome);
    const totalExpense = Number(data.totalExpense);
    const netIncome = totalIncome - totalExpense;

    return {
      month,
      timeZone,
      totalBalance,
      totalIncome,
      totalExpense,
      netIncome,
      expenseByCategory: buildBreakdown(data.categoryAggregates, TransactionType.EXPENSE, totalExpense),
      incomeByCategory: buildBreakdown(data.categoryAggregates, TransactionType.INCOME, totalIncome),
      recentTransactions: data.recentTransactions.map((tx) => tx.toResponse()),
    };
  }
}
