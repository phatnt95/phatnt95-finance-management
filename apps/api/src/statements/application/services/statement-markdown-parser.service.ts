import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CategoryType, ParsedStatementItem } from '@finance/shared-types';

export interface ParserCategoryOption {
  id: string;
  name: string;
  type: CategoryType;
}

interface TableColumnMap {
  dateIdx: number;
  noteIdx: number;
  debitIdx: number;
  creditIdx: number;
  amountIdx: number;
}

interface ParsedAmount {
  amount: number;
  sign: 'positive' | 'negative' | 'neutral';
}

const SUMMARY_LINE_PATTERNS = [
  'tong cong',
  'tong phat sinh',
  'cong phat sinh',
  'so du dau ky',
  'so du cuoi ky',
  'opening balance',
  'closing balance',
  'total debit',
  'total credit',
  'brought forward',
  'carried forward',
];

const INCOME_NOTE_KEYWORDS = [
  'nhan tien',
  'chuyen den',
  'hoan tien',
  'tra lai',
  'luong',
  'thuong',
  'salary',
  'bonus',
  'refund',
  'cashback',
  'deposit',
  'credit',
];

const EXPENSE_CATEGORY_KEYWORDS: Array<{ noteTerms: string[]; categoryTerms: string[] }> = [
  {
    noteTerms: ['grab', 'be ', 'xanh sm', 'taxi', 'xang', 'petrol', 'gui xe', 've xe', 'bus', 'metro', 'vietjet', 'vietnam airlines'],
    categoryTerms: ['di chuyen', 'giao thong', 'xe', 'transport', 'travel'],
  },
  {
    noteTerms: ['an ', 'com', 'pho', 'bun', 'tra sua', 'cafe', 'coffee', 'highlands', 'starbucks', 'kfc', 'lotteria', 'jollibee', 'shopeefood', 'grabfood', 'nha hang', 'food'],
    categoryTerms: ['an uong', 'thuc an', 'food', 'dining', 'cafe'],
  },
  {
    noteTerms: ['dien ', 'tien dien', 'evn', 'tien nuoc', 'internet', 'wifi', 'fpt', 'viettel', 'vnpt', 'tien nha', 'thue nha', 'hoa don', 'bill'],
    categoryTerms: ['hoa don', 'tien ich', 'nha cua', 'dien nuoc', 'bill', 'utilities'],
  },
  {
    noteTerms: ['shopee', 'lazada', 'tiki', 'sieu thi', 'winmart', 'coopmart', 'bach hoa xanh', 'circle k', 'ministop', 'uniqlo', 'mua sam'],
    categoryTerms: ['mua sam', 'shopping', 'tieu dung'],
  },
  {
    noteTerms: ['benh vien', 'nha thuoc', 'pharmacity', 'long chau', 'kham benh', 'y te', 'bao hiem'],
    categoryTerms: ['suc khoe', 'y te', 'health', 'medical'],
  },
  {
    noteTerms: ['netflix', 'spotify', 'cgv', 'lotte cinema', 'galaxy', 'game', 'giai tri', 'du lich'],
    categoryTerms: ['giai tri', 'entertainment', 'du lich'],
  },
];

const INCOME_CATEGORY_KEYWORDS: Array<{ noteTerms: string[]; categoryTerms: string[] }> = [
  {
    noteTerms: ['luong', 'salary', 'payroll', 'tra luong'],
    categoryTerms: ['luong', 'salary'],
  },
  {
    noteTerms: ['thuong', 'bonus', 'hoa hong', 'commission'],
    categoryTerms: ['thuong', 'bonus'],
  },
  {
    noteTerms: ['lai suat', 'tien lai', 'interest', 'co tuc', 'dividend'],
    categoryTerms: ['dau tu', 'lai', 'investment', 'interest'],
  },
  {
    noteTerms: ['hoan tien', 'cashback', 'refund'],
    categoryTerms: ['hoan tien', 'thu nhap khac', 'other'],
  },
];

@Injectable()
export class StatementMarkdownParserService {
  parse(
    markdown: string,
    categories: ParserCategoryOption[],
  ): Array<Omit<ParsedStatementItem, 'isPossibleDuplicate'>> {
    if (!markdown || !markdown.trim()) {
      return [];
    }

    const lines = markdown.split(/\r?\n/);
    const results: Array<Omit<ParsedStatementItem, 'isPossibleDuplicate'>> = [];
    const consumedLineIndices = new Set<number>();

    // Strategy 1: Parse Markdown tables
    let i = 0;
    while (i < lines.length) {
      const line = lines[i].trim();
      if (this.isTableRow(line)) {
        const headerCells = this.splitTableRow(line);
        const columnMap = this.detectTableColumns(headerCells);

        if (columnMap) {
          consumedLineIndices.add(i);
          i++;

          while (i < lines.length) {
            const rowLine = lines[i].trim();
            if (!this.isTableRow(rowLine)) {
              break;
            }
            consumedLineIndices.add(i);

            if (!this.isTableSeparatorRow(rowLine) && !this.isSummaryLine(rowLine)) {
              const cells = this.splitTableRow(rowLine);
              const parsed = this.parseTableRow(cells, columnMap, categories);
              if (parsed) {
                results.push(parsed);
              }
            }
            i++;
          }
          continue;
        }
      }
      i++;
    }

    // Strategy 2: Fallback to free-form text lines not consumed by tables
    for (let idx = 0; idx < lines.length; idx++) {
      if (consumedLineIndices.has(idx)) {
        continue;
      }

      const trimmed = lines[idx].trim();
      if (!trimmed || this.isTableSeparatorRow(trimmed) || this.isSummaryLine(trimmed)) {
        continue;
      }

      const parsed = this.parseFreeFormLine(trimmed, categories);
      if (parsed) {
        results.push(parsed);
      }
    }

    return results;
  }

  private isTableRow(line: string): boolean {
    return line.includes('|') && line.split('|').length >= 3;
  }

  private isTableSeparatorRow(line: string): boolean {
    return /^\|?[\s:-]+(\|[\s:-]+)+\|?$/.test(line);
  }

  private splitTableRow(line: string): string[] {
    const raw = line.split('|');
    if (raw.length > 0 && raw[0].trim() === '') {
      raw.shift();
    }
    if (raw.length > 0 && raw[raw.length - 1].trim() === '') {
      raw.pop();
    }
    return raw.map((cell) => cell.trim());
  }

  private detectTableColumns(headerCells: string[]): TableColumnMap | null {
    let dateIdx = -1;
    let noteIdx = -1;
    let debitIdx = -1;
    let creditIdx = -1;
    let amountIdx = -1;

    headerCells.forEach((cell, idx) => {
      const normalized = this.normalizeText(cell);
      if (!normalized) return;

      if (
        dateIdx === -1 &&
        /\b(ngay|date|thoi gian|time)\b/.test(normalized) &&
        !normalized.includes('so du')
      ) {
        dateIdx = idx;
      } else if (
        noteIdx === -1 &&
        /(noi dung|dien giai|mo ta|description|details|particulars|memo|ghi chu)/.test(normalized)
      ) {
        noteIdx = idx;
      } else if (
        debitIdx === -1 &&
        /(ghi no|so tien no|phat sinh no|\bno\b|\bchi\b|debit|withdrawal)/.test(normalized)
      ) {
        debitIdx = idx;
      } else if (
        creditIdx === -1 &&
        /(ghi co|so tien co|phat sinh co|\bco\b|\bthu\b|credit|deposit)/.test(normalized)
      ) {
        creditIdx = idx;
      } else if (
        amountIdx === -1 &&
        /(so tien|amount|gia tri|value)/.test(normalized) &&
        !normalized.includes('so du') &&
        !normalized.includes('balance')
      ) {
        amountIdx = idx;
      }
    });

    if (dateIdx === -1 || (debitIdx === -1 && creditIdx === -1 && amountIdx === -1)) {
      return null;
    }

    return { dateIdx, noteIdx, debitIdx, creditIdx, amountIdx };
  }

  private parseTableRow(
    cells: string[],
    cols: TableColumnMap,
    categories: ParserCategoryOption[],
  ): Omit<ParsedStatementItem, 'isPossibleDuplicate'> | null {
    const dateCell = cells[cols.dateIdx] ?? '';
    const occurredAt = this.parseDateFromText(dateCell);
    if (!occurredAt) {
      return null;
    }

    let note = cols.noteIdx !== -1 ? (cells[cols.noteIdx] ?? '').trim() : '';
    if (!note) {
      note = cells
        .filter(
          (_, idx) =>
            idx !== cols.dateIdx &&
            idx !== cols.debitIdx &&
            idx !== cols.creditIdx &&
            idx !== cols.amountIdx,
        )
        .join(' ')
        .trim();
    }

    let type: CategoryType | null = null;
    let amount = 0;

    if (cols.debitIdx !== -1 || cols.creditIdx !== -1) {
      const debitParsed = cols.debitIdx !== -1 ? this.parseAmount(cells[cols.debitIdx] ?? '') : null;
      const creditParsed =
        cols.creditIdx !== -1 ? this.parseAmount(cells[cols.creditIdx] ?? '') : null;

      if (creditParsed && creditParsed.amount > 0 && (!debitParsed || debitParsed.amount === 0)) {
        type = CategoryType.INCOME;
        amount = creditParsed.amount;
      } else if (debitParsed && debitParsed.amount > 0) {
        type = CategoryType.EXPENSE;
        amount = debitParsed.amount;
      }
    }

    if (amount <= 0 && cols.amountIdx !== -1) {
      const amountParsed = this.parseAmount(cells[cols.amountIdx] ?? '');
      if (amountParsed && amountParsed.amount > 0) {
        amount = amountParsed.amount;
        if (amountParsed.sign === 'positive') {
          type = CategoryType.INCOME;
        } else if (amountParsed.sign === 'negative') {
          type = CategoryType.EXPENSE;
        } else {
          type = this.inferTypeFromNote(note);
        }
      }
    }

    if (!type || amount <= 0) {
      return null;
    }

    const cleanNote = this.cleanNote(note) || 'Giao dich sao ke';
    return {
      id: randomUUID(),
      type,
      amount,
      occurredAt,
      note: cleanNote,
      suggestedCategoryId: this.suggestCategoryId(cleanNote, type, categories),
    };
  }

  private parseFreeFormLine(
    line: string,
    categories: ParserCategoryOption[],
  ): Omit<ParsedStatementItem, 'isPossibleDuplicate'> | null {
    const dateMatch = line.match(
      /(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{4})(?:\s+(\d{1,2}:\d{2}(?::\d{2})?))?/,
    );
    if (!dateMatch) {
      return null;
    }

    const occurredAt = this.parseDateFromText(dateMatch[0]);
    if (!occurredAt) {
      return null;
    }

    const withoutDate = line.replace(dateMatch[0], ' ').trim();
    const amountRegex =
      /([+-]?\s*(?:\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,]\d{1,2})?\s*(?:vnd|vnđ|đ|₫)?|\(\s*(?:\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,]\d{1,2})?\s*\))/gi;

    const candidates: Array<{ raw: string; parsed: ParsedAmount }> = [];
    let match: RegExpExecArray | null;
    while ((match = amountRegex.exec(withoutDate)) !== null) {
      const rawToken = match[0].trim();
      const hasThousandSep = /\d[.,]\d{3}/.test(rawToken);
      const hasSign = /^[+-]|\(.*\)/.test(rawToken);
      const hasCurrency = /(vnd|vnđ|đ|₫)/i.test(rawToken);
      const parsed = this.parseAmount(rawToken);

      if (parsed && parsed.amount > 0 && (hasThousandSep || hasSign || hasCurrency || parsed.amount >= 1000)) {
        candidates.push({ raw: rawToken, parsed });
      }
    }

    if (candidates.length === 0) {
      return null;
    }

    // Prefer explicitly signed amount, otherwise take the first valid amount candidate
    const chosen = candidates.find((c) => c.parsed.sign !== 'neutral') ?? candidates[0];
    const noteRaw = withoutDate.replace(chosen.raw, ' ');
    const note = this.cleanNote(noteRaw) || 'Giao dich sao ke';

    let type: CategoryType;
    if (chosen.parsed.sign === 'positive') {
      type = CategoryType.INCOME;
    } else if (chosen.parsed.sign === 'negative') {
      type = CategoryType.EXPENSE;
    } else {
      type = this.inferTypeFromNote(note);
    }

    return {
      id: randomUUID(),
      type,
      amount: chosen.parsed.amount,
      occurredAt,
      note,
      suggestedCategoryId: this.suggestCategoryId(note, type, categories),
    };
  }

  private parseDateFromText(text: string): string | null {
    const trimmed = text.trim();
    if (!trimmed) return null;

    // YYYY-MM-DD [HH:mm[:ss]]
    const isoMatch = trimmed.match(/(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]);
      const day = Number(isoMatch[3]);
      const hour = Number(isoMatch[4] ?? 0);
      const minute = Number(isoMatch[5] ?? 0);
      const second = Number(isoMatch[6] ?? 0);
      return this.buildIsoDate(year, month, day, hour, minute, second);
    }

    // DD/MM/YYYY or DD-MM-YYYY [HH:mm[:ss]]
    const dmyMatch = trimmed.match(
      /(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/,
    );
    if (dmyMatch) {
      const day = Number(dmyMatch[1]);
      const month = Number(dmyMatch[2]);
      const year = Number(dmyMatch[3]);
      const hour = Number(dmyMatch[4] ?? 0);
      const minute = Number(dmyMatch[5] ?? 0);
      const second = Number(dmyMatch[6] ?? 0);
      return this.buildIsoDate(year, month, day, hour, minute, second);
    }

    return null;
  }

  private buildIsoDate(
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number,
  ): string | null {
    if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
      return null;
    }
    const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }
    return date.toISOString();
  }

  parseAmount(raw: string): ParsedAmount | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    let sign: 'positive' | 'negative' | 'neutral' = 'neutral';
    if (trimmed.startsWith('+')) {
      sign = 'positive';
    } else if (trimmed.startsWith('-') || (trimmed.startsWith('(') && trimmed.endsWith(')'))) {
      sign = 'negative';
    }

    let cleaned = trimmed
      .replace(/(vnd|vnđ|đ|₫)/gi, '')
      .replace(/[+\-()\s]/g, '');

    if (!cleaned || !/^\d[\d.,]*$/.test(cleaned)) {
      return null;
    }

    // Strip decimal suffix like .00 or ,50 (1-2 digits after last separator)
    if (/[.,]\d{1,2}$/.test(cleaned)) {
      cleaned = cleaned.replace(/[.,]\d{1,2}$/, '');
    }

    const digitsOnly = cleaned.replace(/[.,]/g, '');
    if (!digitsOnly) return null;

    const amount = Number(digitsOnly);
    if (!Number.isFinite(amount) || amount <= 0) {
      return null;
    }

    return { amount: Math.round(amount), sign };
  }

  private inferTypeFromNote(note: string): CategoryType {
    const normalized = this.normalizeText(note);
    if (INCOME_NOTE_KEYWORDS.some((kw) => normalized.includes(kw))) {
      return CategoryType.INCOME;
    }
    return CategoryType.EXPENSE;
  }

  private suggestCategoryId(
    note: string,
    type: CategoryType,
    categories: ParserCategoryOption[],
  ): string | null {
    const matchingCategories = categories.filter((c) => c.type === type);
    if (matchingCategories.length === 0) {
      return null;
    }

    const normalizedNote = ` ${this.normalizeText(note)} `;

    // 1. Direct category name match in note
    for (const cat of matchingCategories) {
      const normalizedCat = this.normalizeText(cat.name);
      if (normalizedCat && normalizedNote.includes(normalizedCat)) {
        return cat.id;
      }
    }

    // 2. Keyword heuristic match
    const keywordGroups =
      type === CategoryType.INCOME ? INCOME_CATEGORY_KEYWORDS : EXPENSE_CATEGORY_KEYWORDS;

    for (const group of keywordGroups) {
      if (group.noteTerms.some((term) => normalizedNote.includes(term))) {
        const matchedCat = matchingCategories.find((cat) => {
          const normalizedCat = this.normalizeText(cat.name);
          return group.categoryTerms.some((catTerm) => normalizedCat.includes(catTerm));
        });
        if (matchedCat) {
          return matchedCat.id;
        }
      }
    }

    return null;
  }

  private isSummaryLine(line: string): boolean {
    const normalized = this.normalizeText(line);
    return SUMMARY_LINE_PATTERNS.some((pattern) => normalized.includes(pattern));
  }

  private cleanNote(note: string): string {
    return note
      .replace(/^[\s\-|:•*]+/, '')
      .replace(/[\s\-|:]+$/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 500);
  }

  private normalizeText(text: string): string {
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim();
  }
}
