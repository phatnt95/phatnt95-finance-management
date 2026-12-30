import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DashboardController } from './presentation/controllers/dashboard.controller';
import { GetDashboardSummaryUseCase } from './application/use-cases/get-dashboard-summary.use-case';
import { IDashboardRepository } from './domain/repositories/dashboard.repository.interface';
import { PrismaDashboardRepository } from './infrastructure/repositories/prisma-dashboard.repository';

@Module({
  imports: [AuthModule],
  controllers: [DashboardController],
  providers: [
    GetDashboardSummaryUseCase,
    {
      provide: IDashboardRepository,
      useClass: PrismaDashboardRepository,
    },
  ],
})
export class DashboardModule {}
