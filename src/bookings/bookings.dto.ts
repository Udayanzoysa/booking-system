import { BookingPaymentStatus, LeadSource } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ManualPaymentDto } from '../payments/payments.dto';
import { EXPLICIT_OFFSET } from '../lanes/time-range.dto';
import { E164_PHONE, normalizePhone } from '../tenants/phone';

export class CreateBookingDto {
  @ValidateIf((dto: CreateBookingDto) => dto.slotId !== undefined || dto.slotIds === undefined)
  @IsUUID()
  slotId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(48)
  @IsUUID('all', { each: true })
  slotIds?: string[];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  headcount?: number;

  @Transform(({ value }: { value: unknown }) => normalizePhone(value))
  @IsOptional()
  @Matches(E164_PHONE, { message: 'contactPhone must be a valid phone number' })
  contactPhone?: string;

  @IsOptional()
  @IsEnum(LeadSource)
  leadSource?: LeadSource;

  @IsOptional()
  @IsUUID()
  leadOwnerId?: string;

  @IsOptional()
  @IsUUID()
  customerId?: string;

  @IsOptional()
  @IsUUID()
  cancellationPolicyId?: string;

  @IsOptional()
  @Matches(/^(?:0|[1-9]\d{0,9})(?:\.\d{1,4})?$/)
  depositRequired?: string;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ManualPaymentDto)
  initialPayment?: ManualPaymentDto;

  @IsOptional()
  @IsUUID()
  initialWalletPaymentKey?: string;
}

export class BookingListDto {
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  bookingId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  customerQuery?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsIn(['confirmed', 'held', 'past'])
  status?: 'confirmed' | 'held' | 'past';

  @IsOptional()
  @IsEnum(BookingPaymentStatus)
  paymentStatus?: BookingPaymentStatus;

  @IsOptional()
  @IsUUID()
  leadOwnerId?: string;

  @IsOptional()
  @IsDateString({ strict: true, strictSeparator: true })
  @Matches(EXPLICIT_OFFSET)
  startsAt?: string;

  @IsOptional()
  @IsDateString({ strict: true, strictSeparator: true })
  @Matches(EXPLICIT_OFFSET)
  endsAt?: string;

  @IsOptional()
  @IsUUID()
  cursor?: string;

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
}

export class RescheduleBookingDto {
  @IsUUID()
  slotId!: string;
}

export class CancelBookingDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;

  @IsOptional()
  @IsBoolean()
  waiveFee?: boolean;

  @IsOptional()
  @IsBoolean()
  creditWallet?: boolean;
}
