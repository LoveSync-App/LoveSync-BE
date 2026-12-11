import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RequestRegisterOtpDto {
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  name?: string;
}
