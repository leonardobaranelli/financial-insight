import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

function trimIncoming({ value }: { value: unknown }): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class FixedChargeDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  id?: string;

  @Transform(trimIncoming)
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  label!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2_000_000_000)
  amount!: number;
}

export class UpdateSettingsDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2_000_000_000)
  rentPrincipal!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10_000)
  dailyRateBps!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(31)
  graceDays!: number;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  debtStart!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  horizonEnd!: string;

  @Transform(trimIncoming)
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  personAName!: string;

  @Transform(trimIncoming)
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  personBName!: string;

  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => FixedChargeDto)
  fixedCharges!: FixedChargeDto[];
}

export class CreateExtraDto {
  @Transform(trimIncoming)
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  label!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2_000_000_000)
  amount!: number;
}
