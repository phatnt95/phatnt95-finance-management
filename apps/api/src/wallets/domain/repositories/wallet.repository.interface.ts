import { WalletType } from '@finance/shared-types';
import { Wallet } from '../entities/wallet.entity';

export interface CreateWalletData {
  userId: string;
  name: string;
  type: WalletType;
  initialBalance: bigint;
  balance: bigint;
  icon?: string | null;
  color?: string | null;
}

export interface UpdateWalletData {
  name?: string;
  type?: WalletType;
  icon?: string | null;
  color?: string | null;
  archived?: boolean;
}

export interface IWalletRepository {
  create(data: CreateWalletData): Promise<Wallet>;
  findAllByUserId(userId: string, includeArchived: boolean): Promise<Wallet[]>;
  findById(id: string): Promise<Wallet | null>;
  update(id: string, data: UpdateWalletData): Promise<Wallet>;
  archive(id: string): Promise<Wallet>;
}

export const IWalletRepository = Symbol('IWalletRepository');
