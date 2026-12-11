import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { DiscoveryGender } from '../schemas/discovery-profile.schema';
import { MatchMessageType } from '../schemas/match-message.schema';
import { SwipeAction } from '../schemas/swipe.schema';

export class QuizAnswerDto {
  @IsString()
  questionId: string;

  @IsString()
  answerKey: string;

  @IsOptional()
  @IsString()
  answerText?: string;
}

export class DiscoveryPreferencesDto {
  @IsOptional()
  @IsInt()
  @Min(18)
  @Max(80)
  minAge?: number;

  @IsOptional()
  @IsInt()
  @Min(18)
  @Max(80)
  maxAge?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(500)
  maxDistanceKm?: number;
}

export class UpsertDiscoveryProfileDto {
  @IsEnum(DiscoveryGender)
  gender: DiscoveryGender;

  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(DiscoveryGender, { each: true })
  interestedIn: DiscoveryGender[];

  @IsInt()
  @Min(1940)
  @Max(2010)
  birthYear: number;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  bio?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  photos?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  interests?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(100)
  province?: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => DiscoveryPreferencesDto)
  preferences?: DiscoveryPreferencesDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuizAnswerDto)
  quizAnswers?: QuizAnswerDto[];

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;
}

export class UpdatePreferencesDto {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(DiscoveryGender, { each: true })
  interestedIn?: DiscoveryGender[];

  @IsOptional()
  @IsInt()
  @Min(18)
  @Max(80)
  minAge?: number;

  @IsOptional()
  @IsInt()
  @Min(18)
  @Max(80)
  maxAge?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(500)
  maxDistanceKm?: number;

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  province?: string;
}

export class UpdateDiscoveryLocationDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  province?: string;
}

export class CreateSwipeDto {
  @IsString()
  targetUserId: string;

  @IsEnum(SwipeAction)
  action: SwipeAction;
}

export class SendMatchMessageDto {
  @IsOptional()
  @IsEnum(MatchMessageType)
  type?: MatchMessageType;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  content?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  imageUrl?: string;
}
