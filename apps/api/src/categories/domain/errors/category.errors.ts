import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';

export class CategoryNotFoundException extends NotFoundException {
  constructor(id: string) {
    super({
      statusCode: 404,
      error: 'Not Found',
      message: `Category "${id}" not found`,
      code: 'CATEGORY_NOT_FOUND',
    });
  }
}

export class CategoryForbiddenException extends ForbiddenException {
  constructor() {
    super({
      statusCode: 403,
      error: 'Forbidden',
      message: 'You do not have permission to access this category',
      code: 'CATEGORY_FORBIDDEN',
    });
  }
}

export class CategoryAlreadyExistsException extends ConflictException {
  constructor(name: string, type: string) {
    super({
      statusCode: 409,
      error: 'Conflict',
      message: `Category "${name}" with type "${type}" already exists`,
      code: 'CATEGORY_ALREADY_EXISTS',
    });
  }
}
