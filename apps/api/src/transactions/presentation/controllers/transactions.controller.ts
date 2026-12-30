import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { TransactionListResponse, TransactionResponse } from '@finance/shared-types';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard';
import { CurrentUser } from '../../../auth/presentation/decorators/current-user.decorator';
import { CreateTransactionDto } from '../../application/dtos/create-transaction.dto';
import { UpdateTransactionDto } from '../../application/dtos/update-transaction.dto';
import { ListTransactionsQueryDto } from '../../application/dtos/list-transactions-query.dto';
import { CreateTransactionUseCase } from '../../application/use-cases/create-transaction.use-case';
import { ListTransactionsUseCase } from '../../application/use-cases/list-transactions.use-case';
import { GetTransactionUseCase } from '../../application/use-cases/get-transaction.use-case';
import { UpdateTransactionUseCase } from '../../application/use-cases/update-transaction.use-case';
import { DeleteTransactionUseCase } from '../../application/use-cases/delete-transaction.use-case';

@ApiTags('Transactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createTransactionUseCase: CreateTransactionUseCase,
    private readonly listTransactionsUseCase: ListTransactionsUseCase,
    private readonly getTransactionUseCase: GetTransactionUseCase,
    private readonly updateTransactionUseCase: UpdateTransactionUseCase,
    private readonly deleteTransactionUseCase: DeleteTransactionUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a transaction (INCOME, EXPENSE, or TRANSFER)' })
  @ApiResponse({ status: 201, description: 'Transaction created and wallet balance updated.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden wallet or category.' })
  @ApiResponse({ status: 404, description: 'Wallet or category not found.' })
  async create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateTransactionDto,
  ): Promise<TransactionResponse> {
    return this.createTransactionUseCase.execute(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List transactions with filters and pagination' })
  @ApiResponse({ status: 200, description: 'Transactions returned successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async findAll(
    @CurrentUser('userId') userId: string,
    @Query() query: ListTransactionsQueryDto,
  ): Promise<TransactionListResponse> {
    return this.listTransactionsUseCase.execute(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get transaction details by ID' })
  @ApiResponse({ status: 200, description: 'Transaction returned successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Transaction not found.' })
  async findOne(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TransactionResponse> {
    return this.getTransactionUseCase.execute(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a transaction and atomically recalculate wallet balances' })
  @ApiResponse({ status: 200, description: 'Transaction updated successfully.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Transaction not found.' })
  async update(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTransactionDto,
  ): Promise<TransactionResponse> {
    return this.updateTransactionUseCase.execute(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a transaction and revert wallet balances' })
  @ApiResponse({ status: 200, description: 'Transaction deleted and balances reverted.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Transaction not found.' })
  async remove(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TransactionResponse> {
    return this.deleteTransactionUseCase.execute(userId, id);
  }
}
