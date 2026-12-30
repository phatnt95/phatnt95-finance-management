import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { CategoryType, TransactionType } from '@finance/shared-types';
import { PrismaService } from '../../../prisma/prisma.service';
import { WalletForbiddenException, WalletNotFoundException } from '../../../wallets/domain/errors/wallet.errors';
import { InvalidTransactionException } from '../../../transactions/domain/errors/transaction.errors';
import {
  IMarkdownConverter,
  UploadedStatementFile,
} from '../interfaces/markdown-converter.interface';
import { StatementMarkdownParserService } from '../services/statement-markdown-parser.service';
import { ParsePdfStatementUseCase } from './parse-pdf-statement.use-case';

describe('ParsePdfStatementUseCase', () => {
  const userId = 'user-1';
  const walletId = 'wallet-1';

  let useCase: ParsePdfStatementUseCase;
  let prisma: {
    wallet: { findUnique: jest.Mock };
    category: { findMany: jest.Mock };
    transaction: { findMany: jest.Mock };
  };
  let markdownConverter: jest.Mocked<IMarkdownConverter>;
  let parser: StatementMarkdownParserService;

  const validPdfFile: UploadedStatementFile = {
    fieldname: 'file',
    originalname: 'statement.pdf',
    mimetype: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 mock content'),
    size: 1024,
  };

  beforeEach(() => {
    prisma = {
      wallet: { findUnique: jest.fn() },
      category: { findMany: jest.fn() },
      transaction: { findMany: jest.fn() },
    };
    markdownConverter = {
      convertPdfToMarkdown: jest.fn(),
    };
    parser = new StatementMarkdownParserService();
    useCase = new ParsePdfStatementUseCase(
      prisma as unknown as PrismaService,
      markdownConverter,
      parser,
    );
  });

  it('parses PDF markdown and marks possible duplicates from existing transactions', async () => {
    prisma.wallet.findUnique.mockResolvedValue({
      id: walletId,
      userId,
      name: 'VCB',
      archived: false,
    });
    markdownConverter.convertPdfToMarkdown.mockResolvedValue(`
| Ngày | Nội dung | Ghi nợ | Ghi có |
|---|---|---|---|
| 10/12/2026 | GrabBike | 50.000 | |
| 11/12/2026 | Nhan luong | | 10.000.000 |
`);
    prisma.category.findMany.mockResolvedValue([
      { id: 'cat-1', name: 'Di chuyển', type: CategoryType.EXPENSE },
      { id: 'cat-2', name: 'Lương', type: CategoryType.INCOME },
    ]);
    prisma.transaction.findMany.mockResolvedValue([
      {
        type: TransactionType.EXPENSE,
        amount: 50000n,
        occurredAt: new Date('2026-12-10T14:00:00.000Z'),
      },
    ]);

    const result = await useCase.execute(userId, walletId, validPdfFile);

    expect(result.walletId).toBe(walletId);
    expect(result.items).toHaveLength(2);
    expect(result.items[0].isPossibleDuplicate).toBe(true);
    expect(result.items[0].suggestedCategoryId).toBe('cat-1');
    expect(result.items[1].isPossibleDuplicate).toBe(false);
    expect(result.items[1].suggestedCategoryId).toBe('cat-2');
    expect(result.rawMarkdownPreview).toContain('GrabBike');
  });

  it('returns empty items when pdfplumber returns empty markdown', async () => {
    prisma.wallet.findUnique.mockResolvedValue({
      id: walletId,
      userId,
      name: 'VCB',
      archived: false,
    });
    markdownConverter.convertPdfToMarkdown.mockResolvedValue('   ');

    const result = await useCase.execute(userId, walletId, validPdfFile);

    expect(result).toEqual({
      walletId,
      items: [],
      rawMarkdownPreview: '',
    });
  });

  it('throws BadRequestException when file is missing or not a PDF', async () => {
    await expect(useCase.execute(userId, walletId, undefined)).rejects.toThrow(
      BadRequestException,
    );

    const txtFile: UploadedStatementFile = {
      fieldname: 'file',
      originalname: 'notes.txt',
      mimetype: 'text/plain',
      buffer: Buffer.from('hello'),
      size: 5,
    };
    await expect(useCase.execute(userId, walletId, txtFile)).rejects.toThrow(BadRequestException);
  });

  it('throws PayloadTooLargeException when file exceeds 10MB', async () => {
    const bigFile: UploadedStatementFile = {
      ...validPdfFile,
      size: 10 * 1024 * 1024 + 1,
    };
    await expect(useCase.execute(userId, walletId, bigFile)).rejects.toThrow(
      PayloadTooLargeException,
    );
  });

  it('throws wallet errors for missing, forbidden, or archived wallet', async () => {
    prisma.wallet.findUnique.mockResolvedValue(null);
    await expect(useCase.execute(userId, walletId, validPdfFile)).rejects.toThrow(
      WalletNotFoundException,
    );

    prisma.wallet.findUnique.mockResolvedValue({
      id: walletId,
      userId: 'other-user',
      name: 'Other',
      archived: false,
    });
    await expect(useCase.execute(userId, walletId, validPdfFile)).rejects.toThrow(
      WalletForbiddenException,
    );

    prisma.wallet.findUnique.mockResolvedValue({
      id: walletId,
      userId,
      name: 'Archived',
      archived: true,
    });
    await expect(useCase.execute(userId, walletId, validPdfFile)).rejects.toThrow(
      InvalidTransactionException,
    );
  });
});
