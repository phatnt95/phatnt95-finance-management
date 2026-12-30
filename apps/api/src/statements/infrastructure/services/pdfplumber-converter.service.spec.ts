import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { PdfplumberConverterService } from './pdfplumber-converter.service';

jest.mock('node:child_process', () => ({
  execFile: jest.fn(),
}));

jest.mock('node:fs', () => ({
  existsSync: jest.fn(),
}));

jest.mock('node:fs/promises', () => ({
  writeFile: jest.fn(),
  unlink: jest.fn(),
}));

const mockedExecFile = execFile as unknown as jest.Mock;
const mockedExistsSync = existsSync as jest.Mock;
const mockedWriteFile = fs.writeFile as jest.Mock;
const mockedUnlink = fs.unlink as jest.Mock;

describe('PdfplumberConverterService', () => {
  let service: PdfplumberConverterService;
  const originalPythonBin = process.env.PYTHON_BIN;

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.PYTHON_BIN;
    mockedExistsSync.mockReturnValue(false);
    mockedWriteFile.mockResolvedValue(undefined);
    mockedUnlink.mockResolvedValue(undefined);
    service = new PdfplumberConverterService();
  });

  afterAll(() => {
    if (originalPythonBin === undefined) {
      delete process.env.PYTHON_BIN;
    } else {
      process.env.PYTHON_BIN = originalPythonBin;
    }
  });

  it('executes python3 with pdfplumber, returns stdout markdown, and cleans up temp file', async () => {
    const expectedMarkdown = '| Ngày | Nội dung | Số tiền |\n| --- | --- | --- |\n| 10/12/2026 | Grab Bike | -50.000 |\n';
    mockedExecFile.mockImplementation((_cmd, _args, _opts, cb) => {
      cb(null, { stdout: expectedMarkdown, stderr: '' });
    });

    const buffer = Buffer.from('%PDF-1.4 mock content');
    const result = await service.convertPdfToMarkdown(buffer, 'statement.pdf');

    expect(result).toBe(expectedMarkdown);
    expect(mockedWriteFile).toHaveBeenCalledWith(
      expect.stringMatching(/statement-.*\.pdf$/),
      buffer,
    );
    expect(mockedExecFile).toHaveBeenCalledWith(
      'python3',
      ['-c', expect.stringContaining('pdfplumber'), expect.stringMatching(/statement-.*\.pdf$/)],
      expect.objectContaining({
        timeout: 30_000,
        maxBuffer: 10 * 1024 * 1024,
        windowsHide: true,
      }),
      expect.any(Function),
    );
    expect(mockedUnlink).toHaveBeenCalledWith(expect.stringMatching(/statement-.*\.pdf$/));
  });

  it('uses .venv/bin/python3 when PYTHON_BIN is not set and local .venv exists', async () => {
    const expectedVenvPython = path.resolve(process.cwd(), '.venv/bin/python3');
    mockedExistsSync.mockImplementation((filePath: string) => filePath === expectedVenvPython);
    mockedExecFile.mockImplementation((_cmd, _args, _opts, cb) => {
      cb(null, { stdout: 'markdown', stderr: '' });
    });

    const result = await service.convertPdfToMarkdown(Buffer.from('%PDF-1.4'), 'statement.pdf');

    expect(result).toBe('markdown');
    expect(mockedExecFile).toHaveBeenCalledWith(
      expectedVenvPython,
      ['-c', expect.stringContaining('pdfplumber'), expect.stringMatching(/statement-.*\.pdf$/)],
      expect.any(Object),
      expect.any(Function),
    );
  });

  it('uses ../../.venv/bin/python3 when PYTHON_BIN is not set and workspace-root .venv exists', async () => {
    const expectedRootVenvPython = path.resolve(process.cwd(), '../../.venv/bin/python3');
    mockedExistsSync.mockImplementation((filePath: string) => filePath === expectedRootVenvPython);
    mockedExecFile.mockImplementation((_cmd, _args, _opts, cb) => {
      cb(null, { stdout: 'markdown', stderr: '' });
    });

    const result = await service.convertPdfToMarkdown(Buffer.from('%PDF-1.4'), 'statement.pdf');

    expect(result).toBe('markdown');
    expect(mockedExecFile).toHaveBeenCalledWith(
      expectedRootVenvPython,
      ['-c', expect.stringContaining('pdfplumber'), expect.stringMatching(/statement-.*\.pdf$/)],
      expect.any(Object),
      expect.any(Function),
    );
  });

  it('prioritizes process.env.PYTHON_BIN over .venv and python3', async () => {
    process.env.PYTHON_BIN = '  /custom/python  ';
    mockedExistsSync.mockReturnValue(true);
    mockedExecFile.mockImplementation((_cmd, _args, _opts, cb) => {
      cb(null, { stdout: 'markdown', stderr: '' });
    });

    const result = await service.convertPdfToMarkdown(Buffer.from('%PDF-1.4'), 'statement.pdf');

    expect(result).toBe('markdown');
    expect(mockedExistsSync).not.toHaveBeenCalled();
    expect(mockedExecFile).toHaveBeenCalledWith(
      '/custom/python',
      ['-c', expect.stringContaining('pdfplumber'), expect.stringMatching(/statement-.*\.pdf$/)],
      expect.any(Object),
      expect.any(Function),
    );
  });

  it('returns empty string when stdout is empty', async () => {
    mockedExecFile.mockImplementation((_cmd, _args, _opts, cb) => {
      cb(null, { stdout: '', stderr: '' });
    });

    const result = await service.convertPdfToMarkdown(Buffer.from('%PDF-1.4 empty'));

    expect(result).toBe('');
    expect(mockedUnlink).toHaveBeenCalledTimes(1);
  });

  it('throws ServiceUnavailableException with PDFPLUMBER_UNAVAILABLE on ENOENT', async () => {
    const enoentError = Object.assign(new Error('spawn python3 ENOENT'), { code: 'ENOENT' });
    mockedExecFile.mockImplementation((_cmd, _args, _opts, cb) => {
      cb(enoentError);
    });

    await expect(
      service.convertPdfToMarkdown(Buffer.from('%PDF-1.4'), 'statement.pdf'),
    ).rejects.toThrow(ServiceUnavailableException);

    try {
      await service.convertPdfToMarkdown(Buffer.from('%PDF-1.4'), 'statement.pdf');
    } catch (error) {
      expect(error).toBeInstanceOf(ServiceUnavailableException);
      expect((error as ServiceUnavailableException).getResponse()).toMatchObject({
        statusCode: 503,
        code: 'PDFPLUMBER_UNAVAILABLE',
      });
    }
    expect(mockedUnlink).toHaveBeenCalledTimes(2);
  });

  it("throws ServiceUnavailableException with PDFPLUMBER_UNAVAILABLE when module 'pdfplumber' is missing", async () => {
    const moduleError = Object.assign(new Error('Command failed'), {
      stderr: "ModuleNotFoundError: No module named 'pdfplumber'",
    });
    mockedExecFile.mockImplementation((_cmd, _args, _opts, cb) => {
      cb(moduleError);
    });

    try {
      await service.convertPdfToMarkdown(Buffer.from('%PDF-1.4'), 'statement.pdf');
      fail('Expected ServiceUnavailableException');
    } catch (error) {
      expect(error).toBeInstanceOf(ServiceUnavailableException);
      expect((error as ServiceUnavailableException).getResponse()).toMatchObject({
        statusCode: 503,
        code: 'PDFPLUMBER_UNAVAILABLE',
      });
    }
    expect(mockedUnlink).toHaveBeenCalledTimes(1);
  });

  it('throws BadRequestException with PDF_CONVERSION_FAILED when PDF parsing fails', async () => {
    const parseError = Object.assign(new Error('Command failed'), {
      stderr: 'pdfminer.pdfparser.PDFSyntaxError: No /Root object!',
    });
    mockedExecFile.mockImplementation((_cmd, _args, _opts, cb) => {
      cb(parseError);
    });

    try {
      await service.convertPdfToMarkdown(Buffer.from('corrupt'), 'bad.pdf');
      fail('Expected BadRequestException');
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        code: 'PDF_CONVERSION_FAILED',
      });
    }
    expect(mockedUnlink).toHaveBeenCalledTimes(1);
  });
});
