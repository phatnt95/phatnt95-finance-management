import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MARKDOWN_CONVERTER } from './application/interfaces/markdown-converter.interface';
import { StatementMarkdownParserService } from './application/services/statement-markdown-parser.service';
import { ImportStatementUseCase } from './application/use-cases/import-statement.use-case';
import { ParsePdfStatementUseCase } from './application/use-cases/parse-pdf-statement.use-case';
import { PdfplumberConverterService } from './infrastructure/services/pdfplumber-converter.service';
import { StatementsController } from './presentation/controllers/statements.controller';

@Module({
  imports: [AuthModule],
  controllers: [StatementsController],
  providers: [
    StatementMarkdownParserService,
    ParsePdfStatementUseCase,
    ImportStatementUseCase,
    {
      provide: MARKDOWN_CONVERTER,
      useClass: PdfplumberConverterService,
    },
  ],
})
export class StatementsModule {}
