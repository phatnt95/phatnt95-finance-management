export const MARKDOWN_CONVERTER = 'MARKDOWN_CONVERTER';

export interface UploadedStatementFile {
  fieldname: string;
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

export interface IMarkdownConverter {
  convertPdfToMarkdown(buffer: Buffer, originalName?: string): Promise<string>;
}
