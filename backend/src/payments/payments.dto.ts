import { IsUUID } from 'class-validator';

export class CreateOrderDto {
  @IsUUID()
  packId: string;
}
