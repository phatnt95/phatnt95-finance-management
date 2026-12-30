import { Injectable } from '@nestjs/common';
import { Wallet as PrismaWallet } from '@prisma/client';
import { WalletType } from '@finance/shared-types';
import { PrismaService } from '../../../prisma/prisma.service';
import { Wallet } from '../../domain/entities/wallet.entity';
import {
  CreateWalletData,
  IWalletRepository,
  UpdateWalletData,
} from '../../domain/repositories/wallet.repository.interface';

@Injectable()
export class PrismaWalletRepository implements IWalletRepository {
  constructor(private readonly prisma: PrismaService) {}

  private mapToEntity(dbWallet: PrismaWallet): Wallet {
    return new Wallet(
      dbWallet.id,
      dbWallet.userId,
      dbWallet.name,
      dbWallet.type as WalletType,
      dbWallet.initialBalance,
      dbWallet.balance,
      dbWallet.icon,
      dbWallet.color,
      dbWallet.archived,
      dbWallet.createdAt,
      dbWallet.updatedAt,
    );
  }

  async create(data: CreateWalletData): Promise<Wallet> {
    const created = await this.prisma.wallet.create({
      data: {
        userId: data.userId,
        name: data.name,
        type: data.type,
        initialBalance: data.initialBalance,
        balance: data.balance,
        icon: data.icon ?? null,
        color: data.color ?? null,
      },
    });
    return this.mapToEntity(created);
  }

  async findAllByUserId(userId: string, includeArchived: boolean): Promise<Wallet[]> {
    const wallets = await this.prisma.wallet.findMany({
      where: {
        userId,
        ...(includeArchived ? {} : { archived: false }),
      },
      orderBy: { createdAt: 'asc' },
    });
    return wallets.map((w) => this.mapToEntity(w));
  }

  async findById(id: string): Promise<Wallet | null> {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id },
    });
    return wallet ? this.mapToEntity(wallet) : null;
  }

  async update(id: string, data: UpdateWalletData): Promise<Wallet> {
    const updated = await this.prisma.wallet.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.type !== undefined ? { type: data.type } : {}),
        ...(data.icon !== undefined ? { icon: data.icon } : {}),
        ...(data.color !== undefined ? { color: data.color } : {}),
        ...(data.archived !== undefined ? { archived: data.archived } : {}),
      },
    });
    return this.mapToEntity(updated);
  }

  async archive(id: string): Promise<Wallet> {
    const archived = await this.prisma.wallet.update({
      where: { id },
      data: { archived: true },
    });
    return this.mapToEntity(archived);
  }
}
