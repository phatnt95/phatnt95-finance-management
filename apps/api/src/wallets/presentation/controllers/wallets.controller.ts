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
import { WalletListResponse, WalletResponse } from '@finance/shared-types';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard';
import { CurrentUser } from '../../../auth/presentation/decorators/current-user.decorator';
import { CreateWalletDto } from '../../application/dtos/create-wallet.dto';
import { UpdateWalletDto } from '../../application/dtos/update-wallet.dto';
import { ListWalletsQueryDto } from '../../application/dtos/list-wallets-query.dto';
import { CreateWalletUseCase } from '../../application/use-cases/create-wallet.use-case';
import { ListWalletsUseCase } from '../../application/use-cases/list-wallets.use-case';
import { GetWalletUseCase } from '../../application/use-cases/get-wallet.use-case';
import { UpdateWalletUseCase } from '../../application/use-cases/update-wallet.use-case';
import { ArchiveWalletUseCase } from '../../application/use-cases/archive-wallet.use-case';

@ApiTags('Wallets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallets')
export class WalletsController {
  constructor(
    private readonly createWalletUseCase: CreateWalletUseCase,
    private readonly listWalletsUseCase: ListWalletsUseCase,
    private readonly getWalletUseCase: GetWalletUseCase,
    private readonly updateWalletUseCase: UpdateWalletUseCase,
    private readonly archiveWalletUseCase: ArchiveWalletUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new wallet' })
  @ApiResponse({ status: 201, description: 'Wallet successfully created.' })
  @ApiResponse({ status: 400, description: 'Validation failed or invalid initial balance.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateWalletDto,
  ): Promise<WalletResponse> {
    return this.createWalletUseCase.execute(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List wallets of current user' })
  @ApiResponse({ status: 200, description: 'Wallets returned successfully.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async findAll(
    @CurrentUser('userId') userId: string,
    @Query() query: ListWalletsQueryDto,
  ): Promise<WalletListResponse> {
    return this.listWalletsUseCase.execute(userId, query.includeArchived ?? false);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get wallet details by ID' })
  @ApiResponse({ status: 200, description: 'Wallet returned successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Wallet not found.' })
  async findOne(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<WalletResponse> {
    return this.getWalletUseCase.execute(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update wallet metadata (cannot modify balance directly)' })
  @ApiResponse({ status: 200, description: 'Wallet updated successfully.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Wallet not found.' })
  async update(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateWalletDto,
  ): Promise<WalletResponse> {
    return this.updateWalletUseCase.execute(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Archive a wallet' })
  @ApiResponse({ status: 200, description: 'Wallet archived successfully.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Wallet not found.' })
  async archive(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<WalletResponse> {
    return this.archiveWalletUseCase.execute(userId, id);
  }
}
