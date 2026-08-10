import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export class UpsertWorkScheduleDto {
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek!: number;

  @IsBoolean()
  isWorking!: boolean;

  @IsOptional()
  @IsString()
  @Matches(TIME_RE, { message: 'Время в формате HH:mm' })
  startTime?: string;

  @IsOptional()
  @IsString()
  @Matches(TIME_RE, { message: 'Время в формате HH:mm' })
  endTime?: string;

  @IsOptional()
  @IsString()
  @Matches(TIME_RE, { message: 'Время в формате HH:mm' })
  breakStart?: string | null;

  @IsOptional()
  @IsString()
  @Matches(TIME_RE, { message: 'Время в формате HH:mm' })
  breakEnd?: string | null;
}

export class TimeOffDto {
  @IsDateString({}, { message: 'Дата в формате YYYY-MM-DD' })
  date!: string;

  @IsOptional()
  @IsBoolean()
  allDay?: boolean;

  @IsOptional()
  @IsString()
  @Matches(TIME_RE, { message: 'Время в формате HH:mm' })
  startTime?: string | null;

  @IsOptional()
  @IsString()
  @Matches(TIME_RE, { message: 'Время в формате HH:mm' })
  endTime?: string | null;

  @IsOptional()
  @IsString()
  reason?: string | null;
}
