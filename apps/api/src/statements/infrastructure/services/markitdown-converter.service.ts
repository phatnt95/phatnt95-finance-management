import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { promisify } from 'node:util';
import { IMarkdownConverter } from '../../application/interfaces/markdown-converter.interface';

const execFileAsync = promisify(execFile);

const EXEC_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_BUFFER_BYTES = 10 * 1024 * 1024;

@Injectable()
export class MarkitdownConverterService implements IMarkdownConverter {
  async convertPdfToMarkdown(buffer: Buffer, originalName?: string): Promise<string> {
    const safeExt = originalName?.toLowerCase().endsWith('.pdf') ? '.pdf' : '.pdf';
    const tempFilePath = path.join(os.tmpdir(), `statement-${randomUUID()}${safeExt}`);

    try {
      await fs.writeFile(tempFilePath, buffer);
      const { stdout } = await execFileAsync('python3', ['-m', 'markitdown', tempFilePath], {
        timeout: EXEC_TIMEOUT_MS,
        maxBuffer: MAX_OUTPUT_BUFFER_BYTES,
        windowsHide: true,
      });
      return stdout ?? '';
    } catch (error: unknown) {
      if (this.isMarkitdownUnavailableError(error)) {
        throw new ServiceUnavailableException({
          statusCode: 503,
          error: 'Service Unavailable',
          message:
            'markitdown is not installed or unavailable on this server. Please ensure python3 and markitdown[pdf] are installed.',
          code: 'MARKITDOWN_UNAVAILABLE',
        });
      }

      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Failed to convert PDF file to Markdown using markitdown.',
        code: 'PDF_CONVERSION_FAILED',
      });
    } finally {
      await fs.unlink(tempFilePath).catch(() => undefined);
    }
  }

  private isMarkitdownUnavailableError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
      return false;
    }

    const err = error as { code?: string | number; message?: string; stderr?: string };
    if (err.code === 'ENOENT') {
      return true;
    }

    const combinedText = `${err.message ?? ''} ${err.stderr ?? ''}`.toLowerCase();
    return (
      combinedText.includes('no module named markitdown') ||
      combinedText.includes("no module named 'markitdown'") ||
      combinedText.includes('python3: not found')
    );
  }
}
