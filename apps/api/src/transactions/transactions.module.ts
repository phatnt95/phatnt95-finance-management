import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TransactionsController } from './presentation/controllers/transactions.controller';
import { CreateTransactionUseCase } from './application/use-cases/create-transaction.use-case';
import { ListTransactionsUseCase } from './application/use-cases/list-transactions.use-case';
import { GetTransactionUseCase } from './application/use-cases/get-transaction.use-case';
import { UpdateTransactionUseCase } from './application/use-cases/update-transaction.use-case';
import { DeleteTransactionUseCase } from './application/use-cases/delete-transaction.use-case';
import { ITransactionRepository } from './domain/repositories/transaction.repository.interface';
import { PrismaTransactionRepository } from './infrastructure/repositories/prisma-transaction.repository';

@Module({
  imports: [AuthModule],
  controllers: [TransactionsController],
  providers: [
    CreateTransactionUseCase,
    ListTransactionsUseCase,
    GetTransactionUseCase,
    UpdateTransactionUseCase,
    DeleteTransactionUseCase,
    {
      provide: ITransactionRepository,
      useClass: PrismaTransactionRepository,
    },
  ],
  exports: [ITransactionRepository],
})
export class TransactionsModule {}
