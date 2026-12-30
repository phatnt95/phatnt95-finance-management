import { CategoryType } from '@finance/shared-types';
import {
  ParserCategoryOption,
  StatementMarkdownParserService,
} from './statement-markdown-parser.service';

describe('StatementMarkdownParserService', () => {
  let service: StatementMarkdownParserService;

  const categories: ParserCategoryOption[] = [
    { id: 'cat-food', name: 'Ăn uống', type: CategoryType.EXPENSE },
    { id: 'cat-transport', name: 'Di chuyển', type: CategoryType.EXPENSE },
    { id: 'cat-bills', name: 'Hóa đơn', type: CategoryType.EXPENSE },
    { id: 'cat-salary', name: 'Lương', type: CategoryType.INCOME },
  ];

  beforeEach(() => {
    service = new StatementMarkdownParserService();
  });

  it('parses Vietnamese bank statement Markdown table with debit/credit columns and skips summary rows', () => {
    const markdown = `
# Sao kê tài khoản

| Ngày giao dịch | Nội dung | Ghi nợ | Ghi có | Số dư |
|---|---|---|---|---|
| 01/12/2026 | Số dư đầu kỳ | | | 10.000.000 |
| 05/12/2026 08:30 | Thanh toan GrabBike | 45.000 | | 9.955.000 |
| 10/12/2026 | Nhan luong thang 12 | | 25,000,000 | 34.955.000 |
| 15/12/2026 | Highlands Coffee | 65.000,00 | | 34.890.000 |
| 31/12/2026 | Tổng cộng phát sinh | 110.000 | 25.000.000 | |
| 31/12/2026 | Số dư cuối kỳ | | | 34.890.000 |
`;

    const items = service.parse(markdown, categories);

    expect(items).toHaveLength(3);

    expect(items[0]).toMatchObject({
      type: CategoryType.EXPENSE,
      amount: 45000,
      occurredAt: '2026-12-05T08:30:00.000Z',
      note: 'Thanh toan GrabBike',
      suggestedCategoryId: 'cat-transport',
    });

    expect(items[1]).toMatchObject({
      type: CategoryType.INCOME,
      amount: 25000000,
      occurredAt: '2026-12-10T00:00:00.000Z',
      note: 'Nhan luong thang 12',
      suggestedCategoryId: 'cat-salary',
    });

    expect(items[2]).toMatchObject({
      type: CategoryType.EXPENSE,
      amount: 65000,
      occurredAt: '2026-12-15T00:00:00.000Z',
      note: 'Highlands Coffee',
      suggestedCategoryId: 'cat-food',
    });
  });

  it('parses single-amount Markdown table with +/- signs and ignores invalid rows', () => {
    const markdown = `
| Date | Description | Amount |
|---|---|---|
| 2026-12-01 | Tien dien EVN | -1.250.000 VND |
| 2026-12-02 | Hoan tien cashback | +150,000 đ |
| invalid-date | Dong loi | 100.000 |
| 2026-12-03 | Giao dich 0 dong | 0 |
`;

    const items = service.parse(markdown, categories);

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      type: CategoryType.EXPENSE,
      amount: 1250000,
      occurredAt: '2026-12-01T00:00:00.000Z',
      note: 'Tien dien EVN',
      suggestedCategoryId: 'cat-bills',
    });
    expect(items[1]).toMatchObject({
      type: CategoryType.INCOME,
      amount: 150000,
      occurredAt: '2026-12-02T00:00:00.000Z',
      note: 'Hoan tien cashback',
    });
  });

  it('falls back to free-form text lines when there is no Markdown table', () => {
    const markdown = `
SAO KE CHI TIET
18/12/2026 19:45:10 -250.000 VND Com tam Ba Ghien
2026-12-20 +1,500,000 Chuyen den tu Cong ty ABC - Luong
Dong khong co so tien 21/12/2026
`;

    const items = service.parse(markdown, categories);

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      type: CategoryType.EXPENSE,
      amount: 250000,
      occurredAt: '2026-12-18T19:45:10.000Z',
      note: 'Com tam Ba Ghien',
      suggestedCategoryId: 'cat-food',
    });
    expect(items[1]).toMatchObject({
      type: CategoryType.INCOME,
      amount: 1500000,
      occurredAt: '2026-12-20T00:00:00.000Z',
      suggestedCategoryId: 'cat-salary',
    });
  });

  it('returns empty array for empty markdown', () => {
    expect(service.parse('   ', categories)).toEqual([]);
  });
});
