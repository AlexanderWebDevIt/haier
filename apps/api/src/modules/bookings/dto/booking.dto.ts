import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class CreateBookingDto {
  @IsString()
  @MinLength(2, { message: 'Укажите имя' })
  name!: string;

  @IsString()
  @Matches(/^\+?[0-9\s()-]{7,18}$/, { message: 'Некорректный телефон' })
  phone!: string;

  @Type(() => Number)
  @IsInt()
  serviceId!: number;

  @IsString()
  @Matches(DATE_RE, { message: 'Дата в формате YYYY-MM-DD' })
  date!: string;

  @IsString()
  @Matches(TIME_RE, { message: 'Время в формате HH:mm' })
  time!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CancelBookingDto {
  @IsString()
  @Matches(/^\+?[0-9\s()-]{7,18}$/, { message: 'Некорректный телефон' })
  phone!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class RescheduleBookingDto extends CancelBookingDto {
  @IsString()
  @Matches(DATE_RE, { message: 'Дата в формате YYYY-MM-DD' })
  date!: string;

  @IsString()
  @Matches(TIME_RE, { message: 'Время в формате HH:mm' })
  time!: string;
}

export class UpdateBookingStatusDto {
  @IsString()
  status!: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';

  @IsOptional()
  @IsString()
  reason?: string;
}
