import { Transform, Type } from 'class-transformer';
import { IsEmail, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { E164_PHONE, normalizePhone } from './phone';

export class CustomerListQueryDto {
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsUUID()
  after?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class CreateCustomerDto {
  @IsString()
  @Matches(/\S/u)
  @MaxLength(120)
  name!: string;

  @Transform(({ value }: { value: unknown }) => (value === null ? null : normalizePhone(value)))
  @IsOptional()
  @Matches(E164_PHONE, { message: 'phone must use international format or 07XXXXXXXX' })
  phone?: string | null;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string | null;
}

export class UpdateOwnCustomerDto {
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsString()
  @Matches(/\S/u)
  @MaxLength(120)
  name?: string;

  @Transform(({ value }: { value: unknown }) => (value === null ? null : normalizePhone(value)))
  @IsOptional()
  @Matches(E164_PHONE, { message: 'phone must use international format or 07XXXXXXXX' })
  phone?: string | null;
}

export class UpdateCustomerDto extends UpdateOwnCustomerDto {
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string | null;
}
