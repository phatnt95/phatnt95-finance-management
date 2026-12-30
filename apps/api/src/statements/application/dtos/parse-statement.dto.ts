import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class ParseStatementDto {
  @ApiProperty({ format: 'uuid', description: 'Target wallet ID' })
  @IsUUID()
  walletId!: string;
}
