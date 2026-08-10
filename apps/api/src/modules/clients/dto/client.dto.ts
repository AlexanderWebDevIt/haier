import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateClientDto {
  @IsString()
  @MinLength(2, { message: 'Укажите имя' })
  name!: string;

  @IsString()
  @Matches(/^\+?[0-9\s()-]{7,18}$/, { message: 'Некорректный телефон' })
  phone!: string;

  @IsOptional()
  @IsEmail({}, { message: 'Некорректный email' })
  email?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateClientDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\+?[0-9\s()-]{7,18}$/, { message: 'Некорректный телефон' })
  phone?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Некорректный email' })
  email?: string | null;

  @IsOptional()
  @IsString()
  notes?: string | null;
}
