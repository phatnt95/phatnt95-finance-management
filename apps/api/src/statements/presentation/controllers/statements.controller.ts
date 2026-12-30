import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ImportStatementResponse, ParseStatementResponse } from '@finance/shared-types';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard';
import { CurrentUser } from '../../../auth/presentation/decorators/current-user.decorator';
import { ImportStatementDto } from '../../application/dtos/import-statement.dto';
import { ParseStatementDto } from '../../application/dtos/parse-statement.dto';
import { UploadedStatementFile } from '../../application/interfaces/markdown-converter.interface';
import { ImportStatementUseCase } from '../../application/use-cases/import-statement.use-case';
import { ParsePdfStatementUseCase } from '../../application/use-cases/parse-pdf-statement.use-case';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

@ApiTags('Statements')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('statements')
export class StatementsController {
  constructor(
    private readonly parsePdfStatementUseCase: ParsePdfStatementUseCase,
    private readonly importStatementUseCase: ImportStatementUseCase,
  ) {}

  @Post('parse-pdf')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_UPLOAD_BYTES },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'walletId'],
      properties: {
        file: { type: 'string', format: 'binary' },
        walletId: { type: 'string', format: 'uuid' },
      },
    },
  })
  @ApiOperation({ summary: 'Upload a PDF bank statement, convert via markitdown, and detect transactions' })
  @ApiResponse({ status: 201, description: 'PDF parsed successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid PDF file or wallet.' })
  @ApiResponse({ status: 413, description: 'PDF file exceeds 10MB limit.' })
  @ApiResponse({ status: 503, description: 'markitdown converter is unavailable.' })
  async parsePdf(
    @CurrentUser('userId') userId: string,
    @UploadedFile() file: UploadedStatementFile | undefined,
    @Body() dto: ParseStatementDto,
  ): Promise<ParseStatementResponse> {
    return this.parsePdfStatementUseCase.execute(userId, dto.walletId, file);
  }

  @Post('import')
  @ApiOperation({ summary: 'Bulk import reviewed statement transactions into a wallet' })
  @ApiResponse({ status: 201, description: 'Transactions imported and wallet balance updated.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden wallet or category.' })
  @ApiResponse({ status: 404, description: 'Wallet or category not found.' })
  async importTransactions(
    @CurrentUser('userId') userId: string,
    @Body() dto: ImportStatementDto,
  ): Promise<ImportStatementResponse> {
    return this.importStatementUseCase.execute(userId, dto);
  }
}
