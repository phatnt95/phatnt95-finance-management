import {
  BadRequestException,
  Inject,
  Injectable,
  PayloadTooLargeException,
} from '@nestjs/common';
import { CategoryType, ParseStatementResponse, TransactionType } from '@finance/shared-types';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  WalletForbiddenException,
  WalletNotFoundException,
} from '../../../wallets/domain/errors/wallet.errors';
import { InvalidTransactionException } from '../../../transactions/domain/errors/transaction.errors';
import {
  IMarkdownConverter,
  MARKDOWN_CONVERTER,
  UploadedStatementFile,
} from '../interfaces/markdown-converter.interface';
import { StatementMarkdownParserService } from '../services/statement-markdown-parser.service';

const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_MARKDOWN_PREVIEW_CHARS = 20_000;

@Injectable()
export class ParsePdfStatementUseCase {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(MARKDOWN_CONVERTER) private readonly markdownConverter: IMarkdownConverter,
    private readonly parser: StatementMarkdownParserService,
  ) {}

  async execute(
    userId: string,
    walletId: string,
    file: UploadedStatementFile | undefined,
  ): Promise<ParseStatementResponse> {
    this.validateFile(file);

    const wallet = await this.prisma.wallet.findUnique({ where: { id: walletId } });
    if (!wallet) {
      throw new WalletNotFoundException(walletId);
    }
    if (wallet.userId !== userId) {
      throw new WalletForbiddenException();
    }
    if (wallet.archived) {
      throw new InvalidTransactionException(`Wallet "${wallet.name}" is archived`);
    }

    const markdown = await this.markdownConverter.convertPdfToMarkdown(
      file.buffer,
      file.originalname,
    );

    if (!markdown || !markdown.trim()) {
      return {
        walletId,
        items: [],
        rawMarkdownPreview: '',
      };
    }

    const categories = await this.prisma.category.findMany({
      where: { userId, archived: false },
      select: { id: true, name: true, type: true },
    });

    const parsedItems = this.parser.parse(
      markdown,
      categories.map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type as CategoryType,
      })),
    );

    const duplicateKeys = await this.loadExistingDuplicateKeys(userId, walletId, parsedItems);

    const items = parsedItems.map((item) => {
      const dayKey = item.occurredAt.slice(0, 10);
      const key = `${item.type}|${item.amount}|${dayKey}`;
      return {
        ...item,
        isPossibleDuplicate: duplicateKeys.has(key),
      };
    });

    return {
      walletId,
      items,
      rawMarkdownPreview: markdown.slice(0, MAX_MARKDOWN_PREVIEW_CHARS),
    };
  }

  private validateFile(file: UploadedStatementFile | undefined): asserts file is UploadedStatementFile {
    if (!file || !file.buffer || file.size <= 0) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'A non-empty PDF file is required',
        code: 'INVALID_PDF_FILE',
      });
    }

    if (file.size > MAX_PDF_SIZE_BYTES) {
      throw new PayloadTooLargeException({
        statusCode: 413,
        error: 'Payload Too Large',
        message: 'PDF file must not exceed 10MB',
        code: 'FILE_TOO_LARGE',
      });
    }

    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExtension = file.originalname?.toLowerCase().endsWith('.pdf') ?? false;
    if (!isPdfMime && !isPdfExtension) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Only PDF files (.pdf) are supported',
        code: 'INVALID_PDF_FILE',
      });
    }
  }

  private async loadExistingDuplicateKeys(
    userId: string,
    walletId: string,
    items: Array<{ occurredAt: string }>,
  ): Promise<Set<string>> {
    if (items.length === 0) {
      return new Set();
    }

    const timestamps = items.map((item) => new Date(item.occurredAt).getTime());
    const minDate = new Date(Math.min(...timestamps));
    const maxDate = new Date(Math.max(...timestamps));

    const rangeStart = new Date(
      Date.UTC(minDate.getUTCFullYear(), minDate.getUTCMonth(), minDate.getUTCDate(), 0, 0, 0, 0),
    );
    const rangeEnd = new Date(
      Date.UTC(
        maxDate.getUTCFullYear(),
        maxDate.getUTCMonth(),
        maxDate.getUTCDate(),
        23,
        59,
        59,
        999,
      ),
    );

    const existing = await this.prisma.transaction.findMany({
      where: {
        userId,
        walletId,
        type: { in: [TransactionType.INCOME, TransactionType.EXPENSE] },
        occurredAt: {
          gte: rangeStart,
          lte: rangeEnd,
        },
      },
      select: {
        type: true,
        amount: true,
        occurredAt: true,
      },
    });

    const keys = new Set<string>();
    for (const tx of existing) {
      const dayKey = tx.occurredAt.toISOString().slice(0, 10);
      keys.add(`${tx.type}|${tx.amount.toString()}|${dayKey}`);
    }
    return keys;
  }
}
