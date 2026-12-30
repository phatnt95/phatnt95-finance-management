import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { promisify } from 'node:util';
import { IMarkdownConverter } from '../../application/interfaces/markdown-converter.interface';

const execFileAsync = promisify(execFile);

const EXEC_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_BUFFER_BYTES = 10 * 1024 * 1024;

const PDFPLUMBER_SCRIPT = `
import re
import sys
import pdfplumber


def clean_cell(cell):
    if cell is None:
        return ""
    text = re.sub(r"\\r?\\n", " ", str(cell))
    text = re.sub(r"\\s+", " ", text).strip()
    return text.replace("|", "\\\\|")


def format_table(table):
    if not table or len(table) < 2:
        return None
    cleaned_rows = [[clean_cell(c) for c in row] for row in table if row is not None]
    if len(cleaned_rows) < 2:
        return None
    if all(cell == "" for row in cleaned_rows for cell in row):
        return None
    max_cols = max((len(row) for row in cleaned_rows), default=0)
    if max_cols == 0:
        return None
    norm_rows = [row + [""] * (max_cols - len(row)) for row in cleaned_rows]
    header = "| " + " | ".join(norm_rows[0]) + " |"
    separator = "| " + " | ".join(["---"] * max_cols) + " |"
    body = ["| " + " | ".join(row) + " |" for row in norm_rows[1:]]
    return "\\n".join([header, separator, *body])


def main():
    pdf_path = sys.argv[1]
    output_parts = []
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            tables = page.extract_tables() or []
            md_tables = [md for md in (format_table(tbl) for tbl in tables) if md]
            if md_tables:
                output_parts.append("\\n\\n".join(md_tables))
            else:
                text = (page.extract_text() or "").strip()
                if text:
                    output_parts.append(text)
    if output_parts:
        print("\\n\\n".join(output_parts))


if __name__ == "__main__":
    main()
`.trim();

@Injectable()
export class PdfplumberConverterService implements IMarkdownConverter {
  async convertPdfToMarkdown(buffer: Buffer, originalName?: string): Promise<string> {
    const safeExt = originalName?.toLowerCase().endsWith('.pdf') ? '.pdf' : '.pdf';
    const tempFilePath = path.join(os.tmpdir(), `statement-${randomUUID()}${safeExt}`);

    try {
      await fs.writeFile(tempFilePath, buffer);
      const pythonBin = this.resolvePythonExecutable();
      const { stdout } = await execFileAsync(
        pythonBin,
        ['-c', PDFPLUMBER_SCRIPT, tempFilePath],
        {
          timeout: EXEC_TIMEOUT_MS,
          maxBuffer: MAX_OUTPUT_BUFFER_BYTES,
          windowsHide: true,
        },
      );
      return stdout ?? '';
    } catch (error: unknown) {
      if (this.isPdfplumberUnavailableError(error)) {
        throw new ServiceUnavailableException({
          statusCode: 503,
          error: 'Service Unavailable',
          message:
            'pdfplumber is not installed or unavailable on this server. Please ensure python3 and pdfplumber are installed.',
          code: 'PDFPLUMBER_UNAVAILABLE',
        });
      }

      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Failed to convert PDF file to Markdown using pdfplumber.',
        code: 'PDF_CONVERSION_FAILED',
      });
    } finally {
      await fs.unlink(tempFilePath).catch(() => undefined);
    }
  }

  private resolvePythonExecutable(): string {
    const envPythonBin = process.env.PYTHON_BIN?.trim();
    if (envPythonBin) {
      return envPythonBin;
    }

    const cwd = process.cwd();
    const candidates = [
      path.resolve(cwd, '.venv/bin/python3'),
      path.resolve(cwd, '.venv/bin/python'),
      path.resolve(cwd, '../../.venv/bin/python3'),
      path.resolve(cwd, '../../.venv/bin/python'),
      path.resolve(cwd, '.venv/Scripts/python.exe'),
      path.resolve(cwd, '../../.venv/Scripts/python.exe'),
    ];

    for (const candidate of candidates) {
      if (existsSync(candidate)) {
        return candidate;
      }
    }

    return 'python3';
  }

  private isPdfplumberUnavailableError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
      return false;
    }

    const err = error as { code?: string | number; message?: string; stderr?: string };
    if (err.code === 'ENOENT') {
      return true;
    }

    const combinedText = `${err.message ?? ''} ${err.stderr ?? ''}`.toLowerCase();
    return (
      combinedText.includes('no module named pdfplumber') ||
      combinedText.includes("no module named 'pdfplumber'") ||
      combinedText.includes('python3: not found')
    );
  }
}
