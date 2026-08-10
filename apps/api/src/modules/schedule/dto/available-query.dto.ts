import { Type } from 'class-transformer';
import { IsDateString, IsInt } from 'class-validator';

export class AvailableQueryDto {
  @IsDateString({}, { message: 'Дата в формате YYYY-MM-DD' })
  date!: string;

  @Type(() => Number)
  @IsInt()
  serviceId!: number;
}

export class AvailableRangeQueryDto {
  @IsDateString({}, { message: 'Дата в формате YYYY-MM-DD' })
  from!: string;

  @IsDateString({}, { message: 'Дата в формате YYYY-MM-DD' })
  to!: string;

  @Type(() => Number)
  @IsInt()
  serviceId!: number;
}
