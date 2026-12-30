import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';

export class TransactionNotFoundException extends NotFoundException {
  constructor(id: string) {
    super({
      statusCode: 404,
      error: 'Not Found',
      message: `Transaction "${id}" not found`,
      code: 'TRANSACTION_NOT_FOUND',
    });
  }
}

export class TransactionForbiddenException extends ForbiddenException {
  constructor() {
    super({
      statusCode: 403,
      error: 'Forbidden',
      message: 'You do not have permission to access this transaction',
      code: 'TRANSACTION_FORBIDDEN',
    });
  }
}

export class InsufficientBalanceException extends BadRequestException {
  constructor(walletName?: string) {
    super({
      statusCode: 400,
      error: 'Bad Request',
      message: walletName
        ? `Insufficient balance in wallet "${walletName}"`
        : 'Insufficient balance in wallet',
      code: 'INSUFFICIENT_BALANCE',
    });
  }
}

export class InvalidTransactionException extends BadRequestException {
  constructor(message: string, code = 'INVALID_TRANSACTION') {
    super({
      statusCode: 400,
      error: 'Bad Request',
      message,
      code,
    });
  }
}
