import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DashboardSummaryResponse } from '@finance/shared-types';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard';
import { CurrentUser } from '../../../auth/presentation/decorators/current-user.decorator';
import { DashboardSummaryQueryDto } from '../../application/dtos/dashboard-summary-query.dto';
import { GetDashboardSummaryUseCase } from '../../application/use-cases/get-dashboard-summary.use-case';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly getDashboardSummaryUseCase: GetDashboardSummaryUseCase) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get monthly financial summary for dashboard' })
  @ApiResponse({ status: 200, description: 'Dashboard summary returned successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid month or timeZone.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async getSummary(
    @CurrentUser('userId') userId: string,
    @Query() query: DashboardSummaryQueryDto,
  ): Promise<DashboardSummaryResponse> {
    return this.getDashboardSummaryUseCase.execute(userId, query);
  }
}
