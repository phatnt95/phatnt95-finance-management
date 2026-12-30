import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';

export class WalletNotFoundException extends NotFoundException {
  constructor(id: string) {
    super({
      statusCode: 404,
      error: 'Not Found',
      message: `Wallet "${id}" not found`,
      code: 'WALLET_NOT_FOUND',
    });
  }
}

export class WalletForbiddenException extends ForbiddenException {
  constructor() {
    super({
      statusCode: 403,
      error: 'Forbidden',
      message: 'You do not have permission to access this wallet',
      code: 'WALLET_FORBIDDEN',
    });
  }
}

export class InvalidInitialBalanceException extends BadRequestException {
  constructor() {
    super({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Initial balance cannot be negative for non-credit-card wallets',
      code: 'INVALID_INITIAL_BALANCE',
    });
  }
}
